import * as React from "react";
import {
  mergeNotebookItems,
  type DictionaryEntry,
  type NotebookItem,
} from "@sheng-ci/dictionary-core";

const DB_NAME = "sheng-ci-notebook";
const DB_VERSION = 1;
const STORE_NAME = "items";
const FALLBACK_KEY = "sheng-ci:notebook:v1";

let dbPromise: Promise<IDBDatabase> | null = null;

function openNotebookDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      dbPromise = null;
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "entryId" });
      }
    };
    request.onblocked = () => {
      dbPromise = null;
      reject(new Error("IndexedDB open blocked"));
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      db.onclose = () => {
        dbPromise = null;
      };
      resolve(db);
    };
    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error("IndexedDB error"));
    };
  });
  return dbPromise;
}

function writeFallbackItems(items: NotebookItem[]): void {
  try {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors in private browsing fallback
  }
}

async function readAllItems(): Promise<NotebookItem[]> {
  try {
    const db = await openNotebookDb();
    return await new Promise<NotebookItem[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result ?? []) as NotebookItem[]);
      req.onerror = () => reject(req.error);
      tx.onabort = () =>
        reject(tx.error ?? new Error("IndexedDB transaction aborted"));
    });
  } catch {
    try {
      const raw = localStorage.getItem(FALLBACK_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (item): item is NotebookItem =>
          Boolean(item) &&
          typeof item === "object" &&
          typeof (item as NotebookItem).entryId === "string" &&
          typeof (item as NotebookItem).savedAt === "string",
      );
    } catch {
      return [];
    }
  }
}

async function putNotebookItem(
  item: NotebookItem,
  fallbackItems: NotebookItem[],
): Promise<void> {
  try {
    const db = await openNotebookDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("IndexedDB write error"));
      tx.onabort = () =>
        reject(tx.error ?? new Error("IndexedDB transaction aborted"));
    });
  } catch {
    writeFallbackItems(fallbackItems);
  }
}

async function deleteNotebookItem(
  entryId: string,
  fallbackItems: NotebookItem[],
): Promise<void> {
  try {
    const db = await openNotebookDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.delete(entryId);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error("IndexedDB delete error"));
      tx.onabort = () =>
        reject(tx.error ?? new Error("IndexedDB transaction aborted"));
    });
  } catch {
    writeFallbackItems(fallbackItems);
  }
}

async function writeAllItems(items: NotebookItem[]): Promise<void> {
  try {
    const db = await openNotebookDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      for (const item of items) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("IndexedDB write error"));
      tx.onabort = () =>
        reject(tx.error ?? new Error("IndexedDB transaction aborted"));
    });
  } catch {
    writeFallbackItems(items);
  }
}

// eslint-disable-next-line react-refresh/only-export-components
export function entryToNotebookItem(entry: DictionaryEntry): NotebookItem {
  const now = new Date().toISOString();
  return {
    entryId: entry.id,
    simplified: entry.simplified,
    traditional: entry.traditional,
    pinyinToned: entry.pinyinToned,
    hanViet: entry.hanViet,
    shortDefinitionVi: entry.senses[0]?.definitionVi ?? "",
    hskLevel: entry.hskLevel,
    savedAt: now,
    updatedAt: now,
  };
}

export interface NotebookContextValue {
  items: NotebookItem[];
  isLoaded: boolean;
  isSaved: (entryId: string) => boolean;
  saveEntry: (entry: DictionaryEntry) => Promise<void>;
  removeEntry: (entryId: string) => Promise<void>;
  toggleEntry: (entry: DictionaryEntry) => Promise<boolean>;
  importItems: (incoming: NotebookItem[]) => Promise<{
    addedCount: number;
    updatedCount: number;
    skippedCount: number;
  }>;
  clearAll: () => Promise<void>;
}

const NotebookContext = React.createContext<NotebookContextValue | null>(null);

export function NotebookProvider({
  children,
  initialItems,
}: {
  children: React.ReactNode;
  initialItems?: NotebookItem[];
}) {
  const [items, setItems] = React.useState<NotebookItem[]>(initialItems ?? []);
  const [isLoaded, setIsLoaded] = React.useState<boolean>(
    initialItems !== undefined,
  );

  const itemsRef = React.useRef<NotebookItem[]>(initialItems ?? []);
  const hydratedRef = React.useRef<boolean>(initialItems !== undefined);
  const hydrationPromiseRef = React.useRef<Promise<void>>(Promise.resolve());
  const queueRef = React.useRef<Promise<void>>(Promise.resolve());

  React.useEffect(() => {
    if (initialItems !== undefined) {
      hydratedRef.current = true;
      return;
    }
    let active = true;
    const promise = readAllItems().then((loaded) => {
      if (!active) return;
      loaded.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
      itemsRef.current = loaded;
      hydratedRef.current = true;
      setItems(loaded);
      setIsLoaded(true);
    });
    hydrationPromiseRef.current = promise;
    return () => {
      active = false;
    };
  }, [initialItems]);

  const enqueue = React.useCallback(<T,>(fn: () => Promise<T>): Promise<T> => {
    const run = async () => {
      if (!hydratedRef.current) {
        await hydrationPromiseRef.current;
      }
      return fn();
    };
    const nextResult = queueRef.current.then(run, run);
    queueRef.current = nextResult.then(
      () => undefined,
      () => undefined,
    );
    return nextResult;
  }, []);

  const savedSet = React.useMemo(
    () => new Set(items.map((item) => item.entryId)),
    [items],
  );

  const isSaved = React.useCallback(
    (entryId: string) => savedSet.has(entryId),
    [savedSet],
  );

  const applySave = React.useCallback(async (entry: DictionaryEntry) => {
    const current = itemsRef.current;
    const existing = current.find((item) => item.entryId === entry.id);
    const fresh = entryToNotebookItem(entry);
    const nextItem: NotebookItem = existing
      ? {
          ...fresh,
          savedAt: existing.savedAt,
          ...(existing.note !== undefined ? { note: existing.note } : {}),
        }
      : fresh;
    const filtered = current.filter((item) => item.entryId !== entry.id);
    const next = [nextItem, ...filtered].sort((a, b) =>
      b.savedAt.localeCompare(a.savedAt),
    );
    itemsRef.current = next;
    setItems(next);
    await putNotebookItem(nextItem, next);
  }, []);

  const applyRemove = React.useCallback(async (entryId: string) => {
    const next = itemsRef.current.filter((item) => item.entryId !== entryId);
    itemsRef.current = next;
    setItems(next);
    await deleteNotebookItem(entryId, next);
  }, []);

  const saveEntry = React.useCallback(
    (entry: DictionaryEntry) => enqueue(() => applySave(entry)),
    [enqueue, applySave],
  );

  const removeEntry = React.useCallback(
    (entryId: string) => enqueue(() => applyRemove(entryId)),
    [enqueue, applyRemove],
  );

  const toggleEntry = React.useCallback(
    (entry: DictionaryEntry) =>
      enqueue(async () => {
        const exists = itemsRef.current.some(
          (item) => item.entryId === entry.id,
        );
        if (exists) {
          await applyRemove(entry.id);
          return false;
        }
        await applySave(entry);
        return true;
      }),
    [enqueue, applyRemove, applySave],
  );

  const importItems = React.useCallback(
    (incoming: NotebookItem[]) =>
      enqueue(async () => {
        const result = mergeNotebookItems(itemsRef.current, incoming);
        const sorted = [...result.merged].sort((a, b) =>
          b.savedAt.localeCompare(a.savedAt),
        );
        itemsRef.current = sorted;
        setItems(sorted);
        await writeAllItems(sorted);
        return {
          addedCount: result.addedCount,
          updatedCount: result.updatedCount,
          skippedCount: result.skippedCount,
        };
      }),
    [enqueue],
  );

  const clearAll = React.useCallback(
    () =>
      enqueue(async () => {
        itemsRef.current = [];
        setItems([]);
        await writeAllItems([]);
      }),
    [enqueue],
  );

  const value = React.useMemo<NotebookContextValue>(
    () => ({
      items,
      isLoaded,
      isSaved,
      saveEntry,
      removeEntry,
      toggleEntry,
      importItems,
      clearAll,
    }),
    [
      items,
      isLoaded,
      isSaved,
      saveEntry,
      removeEntry,
      toggleEntry,
      importItems,
      clearAll,
    ],
  );

  return (
    <NotebookContext.Provider value={value}>
      {children}
    </NotebookContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useNotebook(): NotebookContextValue {
  const ctx = React.useContext(NotebookContext);
  if (!ctx) {
    throw new Error("useNotebook must be used within NotebookProvider");
  }
  return ctx;
}
