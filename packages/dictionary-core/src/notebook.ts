import type { NotebookExportV1, NotebookItem } from "./types";
import { normalizeNFC } from "./unicode";

export const NOTEBOOK_SCHEMA_VERSION = 1 as const;

const UTF8_BOM = "\uFEFF";

const CSV_HEADERS = [
  "entryId",
  "simplified",
  "traditional",
  "pinyinToned",
  "hanViet",
  "shortDefinitionVi",
  "hskLevel",
  "note",
  "savedAt",
  "updatedAt",
] as const;

function isValidNotebookItem(value: unknown): value is NotebookItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  if (
    typeof item.entryId !== "string" ||
    item.entryId.length === 0 ||
    typeof item.simplified !== "string" ||
    typeof item.traditional !== "string" ||
    typeof item.pinyinToned !== "string" ||
    typeof item.hanViet !== "string" ||
    typeof item.shortDefinitionVi !== "string" ||
    typeof item.savedAt !== "string" ||
    typeof item.updatedAt !== "string"
  ) {
    return false;
  }
  if (
    item.hskLevel !== null &&
    (typeof item.hskLevel !== "number" || !Number.isFinite(item.hskLevel))
  ) {
    return false;
  }
  if (item.note !== undefined && typeof item.note !== "string") {
    return false;
  }
  return true;
}

function normalizeNotebookItem(item: NotebookItem): NotebookItem {
  const normalized: NotebookItem = {
    entryId: normalizeNFC(item.entryId),
    simplified: normalizeNFC(item.simplified),
    traditional: normalizeNFC(item.traditional),
    pinyinToned: normalizeNFC(item.pinyinToned),
    hanViet: normalizeNFC(item.hanViet),
    shortDefinitionVi: normalizeNFC(item.shortDefinitionVi),
    hskLevel: item.hskLevel,
    savedAt: item.savedAt,
    updatedAt: item.updatedAt,
  };
  if (item.note !== undefined && item.note.length > 0) {
    normalized.note = normalizeNFC(item.note);
  }
  return normalized;
}

export function exportNotebookToJson(
  items: NotebookItem[],
  exportedAt = new Date().toISOString(),
): string {
  const payload: NotebookExportV1 = {
    schemaVersion: NOTEBOOK_SCHEMA_VERSION,
    exportedAt,
    app: "sheng-ci",
    items: items.map(normalizeNotebookItem),
  };
  return JSON.stringify(payload, null, 2);
}

export function importNotebookFromJson(raw: string): {
  items: NotebookItem[];
  errors: string[];
} {
  const errors: string[] = [];
  const items: NotebookItem[] = [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.replace(/^\uFEFF/, ""));
  } catch (err) {
    return {
      items: [],
      errors: [
        `Invalid JSON: ${err instanceof Error ? err.message : String(err)}`,
      ],
    };
  }

  if (!parsed || typeof parsed !== "object") {
    return { items: [], errors: ["Notebook payload must be a JSON object."] };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.schemaVersion !== NOTEBOOK_SCHEMA_VERSION) {
    errors.push(
      `Unsupported schemaVersion: expected ${NOTEBOOK_SCHEMA_VERSION}, got ${String(obj.schemaVersion)}.`,
    );
    return { items: [], errors };
  }

  if (obj.app !== undefined && obj.app !== "sheng-ci") {
    errors.push(`Unexpected app identifier: ${String(obj.app)}.`);
    return { items: [], errors };
  }

  if (!Array.isArray(obj.items)) {
    return { items: [], errors: ["Notebook items must be an array."] };
  }

  obj.items.forEach((candidate, idx) => {
    if (isValidNotebookItem(candidate)) {
      items.push(normalizeNotebookItem(candidate));
    } else {
      errors.push(`Row ${idx}: invalid notebook item shape or missing field.`);
    }
  });

  return { items, errors };
}

function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (
    safe.includes(",") ||
    safe.includes('"') ||
    safe.includes("\n") ||
    safe.includes("\r")
  ) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportNotebookToCsv(items: NotebookItem[]): string {
  const lines: string[] = [CSV_HEADERS.join(",")];

  for (const rawItem of items) {
    const item = normalizeNotebookItem(rawItem);
    const cells = [
      item.entryId,
      item.simplified,
      item.traditional,
      item.pinyinToned,
      item.hanViet,
      item.shortDefinitionVi,
      item.hskLevel === null ? "" : String(item.hskLevel),
      item.note ?? "",
      item.savedAt,
      item.updatedAt,
    ];
    lines.push(cells.map(escapeCsvCell).join(","));
  }

  return UTF8_BOM + lines.join("\r\n");
}

function parseCsvRows(input: string): { rows: string[][]; errors: string[] } {
  const text = input.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  const errors: string[] = [];

  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === undefined) break;

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\r") {
      if (text[i + 1] === "\n") {
        i += 1;
      }
      row.push(field);
      field = "";
      if (row.length > 1 || (row[0] !== undefined && row[0].length > 0)) {
        rows.push(row);
      }
      row = [];
    } else if (ch === "\n") {
      row.push(field);
      field = "";
      if (row.length > 1 || (row[0] !== undefined && row[0].length > 0)) {
        rows.push(row);
      }
      row = [];
    } else {
      field += ch;
    }
  }

  if (inQuotes) {
    errors.push("Unterminated quoted field in CSV input.");
  }

  row.push(field);
  if (row.length > 1 || (row[0] !== undefined && row[0].length > 0)) {
    rows.push(row);
  }

  return { rows, errors };
}

export function importNotebookFromCsv(raw: string): {
  items: NotebookItem[];
  errors: string[];
} {
  const { rows, errors } = parseCsvRows(raw);
  const items: NotebookItem[] = [];

  if (rows.length === 0) {
    return { items, errors: [...errors, "CSV input is empty."] };
  }

  const header = rows[0];
  if (!header) {
    return { items, errors: [...errors, "CSV header row is missing."] };
  }

  const colIndex = new Map<string, number>();
  header.forEach((col, idx) => {
    colIndex.set(col.trim(), idx);
  });

  for (const requiredCol of [
    "entryId",
    "simplified",
    "traditional",
    "pinyinToned",
    "hanViet",
    "shortDefinitionVi",
    "savedAt",
    "updatedAt",
  ]) {
    if (!colIndex.has(requiredCol)) {
      errors.push(`Missing required CSV column: ${requiredCol}.`);
    }
  }

  if (errors.length > 0) {
    return { items, errors };
  }

  const getCell = (cells: string[], col: string): string => {
    const idx = colIndex.get(col);
    if (idx === undefined) return "";
    return cells[idx] ?? "";
  };

  for (let r = 1; r < rows.length; r += 1) {
    const cells = rows[r];
    if (!cells) continue;

    const entryId = getCell(cells, "entryId").trim();
    const savedAt = getCell(cells, "savedAt").trim();
    const updatedAt = getCell(cells, "updatedAt").trim();
    const hskRaw = getCell(cells, "hskLevel").trim();
    let hskLevel: number | null = null;

    if (hskRaw.length > 0) {
      const parsed = Number(hskRaw);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 9) {
        errors.push(`Row ${r}: invalid hskLevel "${hskRaw}".`);
        continue;
      }
      hskLevel = parsed;
    }

    if (!entryId || !savedAt || !updatedAt) {
      errors.push(`Row ${r}: missing entryId, savedAt, or updatedAt.`);
      continue;
    }

    if (
      !Number.isFinite(Date.parse(savedAt)) ||
      !Number.isFinite(Date.parse(updatedAt))
    ) {
      errors.push(`Row ${r}: invalid timestamp in savedAt or updatedAt.`);
      continue;
    }

    const noteVal = getCell(cells, "note");
    const candidate: NotebookItem = {
      entryId,
      simplified: getCell(cells, "simplified"),
      traditional: getCell(cells, "traditional"),
      pinyinToned: getCell(cells, "pinyinToned"),
      hanViet: getCell(cells, "hanViet"),
      shortDefinitionVi: getCell(cells, "shortDefinitionVi"),
      hskLevel,
      savedAt,
      updatedAt,
      ...(noteVal.length > 0 ? { note: noteVal } : {}),
    };

    items.push(normalizeNotebookItem(candidate));
  }

  return { items, errors };
}

function parseTimestamp(iso: string): number {
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

export function mergeNotebookItems(
  existing: NotebookItem[],
  incoming: NotebookItem[],
): {
  merged: NotebookItem[];
  addedCount: number;
  updatedCount: number;
  skippedCount: number;
} {
  const map = new Map<string, NotebookItem>();
  for (const item of existing) {
    const norm = normalizeNotebookItem(item);
    map.set(norm.entryId, norm);
  }

  let addedCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;

  for (const rawItem of incoming) {
    const item = normalizeNotebookItem(rawItem);
    const current = map.get(item.entryId);
    if (!current) {
      map.set(item.entryId, item);
      addedCount += 1;
      continue;
    }

    const incomingMs = parseTimestamp(item.updatedAt);
    const currentMs = parseTimestamp(current.updatedAt);
    if (incomingMs > currentMs) {
      map.set(item.entryId, item);
      updatedCount += 1;
    } else {
      skippedCount += 1;
    }
  }

  const merged = Array.from(map.values()).sort(
    (a, b) => parseTimestamp(b.updatedAt) - parseTimestamp(a.updatedAt),
  );

  return { merged, addedCount, updatedCount, skippedCount };
}
