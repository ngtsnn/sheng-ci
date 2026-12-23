import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import {
  exportNotebookToCsv,
  exportNotebookToJson,
  type NotebookItem,
} from "@sheng-ci/dictionary-core";
import { NotebookProvider } from "@/data/notebook-store";
import { AppProviders } from "@/providers/app-providers";
import { NotebookPage } from "../NotebookPage";

const SAMPLE_ITEMS: NotebookItem[] = [
  {
    entryId: "学生|學生|xue2 sheng5",
    simplified: "学生",
    traditional: "學生",
    pinyinToned: "xuéshēng",
    hanViet: "HỌC SINH",
    shortDefinitionVi: "học sinh, sinh viên",
    hskLevel: 1,
    savedAt: "2026-12-20T10:00:00.000Z",
    updatedAt: "2026-12-20T10:00:00.000Z",
  },
  {
    entryId: "旅行|旅行|lv3 xing2",
    simplified: "旅行",
    traditional: "旅行",
    pinyinToned: "lǚxíng",
    hanViet: "LỮ HÀNH",
    shortDefinitionVi: "du lịch, đi chơi xa",
    hskLevel: 4,
    savedAt: "2026-12-21T10:00:00.000Z",
    updatedAt: "2026-12-21T10:00:00.000Z",
  },
  {
    entryId: "大学|大學|da4 xue2",
    simplified: "大学",
    traditional: "大學",
    pinyinToned: "dàxué",
    hanViet: "ĐẠI HỌC",
    shortDefinitionVi: "trường đại học",
    hskLevel: null,
    savedAt: "2026-12-22T10:00:00.000Z",
    updatedAt: "2026-12-22T10:00:00.000Z",
  },
];

function renderNotebook(
  initialItems: NotebookItem[],
  onSelectEntry?: (entryId: string) => void,
) {
  return render(
    <MemoryRouter>
      <AppProviders>
        <NotebookProvider initialItems={initialItems}>
          <NotebookPage onSelectEntry={onSelectEntry} />
        </NotebookProvider>
      </AppProviders>
    </MemoryRouter>,
  );
}

describe("NotebookPage", () => {
  beforeEach(() => {
    localStorage.setItem("sheng-ci:lang", "vi");
  });

  it("renders empty state with link to search", () => {
    renderNotebook([]);

    expect(screen.getByText("Chưa có từ nào được lưu")).toBeInTheDocument();
    expect(
      screen.getByText(
        'Chạm "Lưu vào Sổ tay" ở bất kỳ từ nào để học lại cả khi ngoại tuyến.',
      ),
    ).toBeInTheDocument();

    const searchLink = screen.getByRole("link", { name: /Tra từ/i });
    expect(searchLink).toHaveAttribute("href", "/");
  });

  it("renders saved items and opens selected entry", async () => {
    const user = userEvent.setup();
    const onSelectEntry = vi.fn();
    renderNotebook(SAMPLE_ITEMS, onSelectEntry);

    expect(screen.getByText("3 từ")).toBeInTheDocument();
    expect(screen.getByText("学生")).toBeInTheDocument();
    expect(screen.getByText("xuéshēng")).toBeInTheDocument();
    expect(screen.getByText("HỌC SINH")).toBeInTheDocument();
    expect(screen.getByText("học sinh, sinh viên")).toBeInTheDocument();
    expect(screen.getByText("HSK 1")).toBeInTheDocument();
    expect(screen.getByText("HSK 4")).toBeInTheDocument();
    expect(screen.getByText("Ngoài phạm vi HSK")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: 'Mở chi tiết từ "学生"' }),
    );
    expect(onSelectEntry).toHaveBeenCalledWith("学生|學生|xue2 sheng5");
  });

  it("filters locally by hanzi, pinyin, Han-Viet, and Vietnamese definition without diacritics", async () => {
    const user = userEvent.setup();
    renderNotebook(SAMPLE_ITEMS);

    const filterInput = screen.getByRole("searchbox", {
      name: "Lọc trong Sổ tay...",
    });

    // Vietnamese diacritic-insensitive definition match
    await user.type(filterInput, "dai hoc");
    expect(screen.getByText("大学")).toBeInTheDocument();
    expect(screen.queryByText("学生")).not.toBeInTheDocument();
    expect(screen.queryByText("旅行")).not.toBeInTheDocument();

    // Han-Viet folded match
    await user.clear(filterInput);
    await user.type(filterInput, "lu hanh");
    expect(screen.getByText("旅行")).toBeInTheDocument();
    expect(screen.queryByText("大学")).not.toBeInTheDocument();

    // Toneless pinyin match for ü-class syllable
    await user.clear(filterInput);
    await user.type(filterInput, "lvxing");
    expect(screen.getByText("旅行")).toBeInTheDocument();
    expect(screen.queryByText("学生")).not.toBeInTheDocument();

    // Hanzi match
    await user.clear(filterInput);
    await user.type(filterInput, "學生");
    expect(screen.getByText("学生")).toBeInTheDocument();
    expect(screen.queryByText("旅行")).not.toBeInTheDocument();
  });

  it("removes a saved item when clicking its remove button", async () => {
    const user = userEvent.setup();
    renderNotebook(SAMPLE_ITEMS);

    await user.click(screen.getByRole("button", { name: 'Bỏ lưu "学生"' }));

    await waitFor(() => {
      expect(screen.queryByText("学生")).not.toBeInTheDocument();
    });
    expect(screen.getByText("2 từ")).toBeInTheDocument();
  });

  it("imports JSON file and displays merge summary banner", async () => {
    renderNotebook([SAMPLE_ITEMS[0]!]);

    const incoming: NotebookItem[] = [
      // Duplicate with same updatedAt -> skipped
      SAMPLE_ITEMS[0]!,
      // New item -> added
      SAMPLE_ITEMS[1]!,
    ];
    const jsonPayload = exportNotebookToJson(incoming);
    const file = new File([jsonPayload], "backup.json", {
      type: "application/json",
    });

    const input = screen.getByTestId("notebook-import-input");
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(
        "Đã nhập 1 từ mới, cập nhật 0, bỏ qua 1 từ trùng.",
      );
    });
    expect(screen.getByText("旅行")).toBeInTheDocument();
    expect(screen.getByText("2 từ")).toBeInTheDocument();
  });

  it("imports CSV file and displays merge summary banner", async () => {
    renderNotebook([SAMPLE_ITEMS[0]!]);

    const updatedItem: NotebookItem = {
      ...SAMPLE_ITEMS[0]!,
      shortDefinitionVi: "học sinh (đã cập nhật)",
      updatedAt: "2026-12-23T12:00:00.000Z",
    };
    const csvPayload = exportNotebookToCsv([updatedItem, SAMPLE_ITEMS[2]!]);
    const file = new File([csvPayload], "notebook.csv", {
      type: "text/csv",
    });

    const input = screen.getByTestId("notebook-import-input");
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(
        "Đã nhập 1 từ mới, cập nhật 1, bỏ qua 0 từ trùng.",
      );
    });
    expect(screen.getByText("học sinh (đã cập nhật)")).toBeInTheDocument();
    expect(screen.getByText("大学")).toBeInTheDocument();
    expect(screen.getByText("2 từ")).toBeInTheDocument();
  });

  it("shows error banner when importing invalid file", async () => {
    renderNotebook(SAMPLE_ITEMS);

    const file = new File(["not valid json at all"], "broken.json", {
      type: "application/json",
    });

    const input = screen.getByTestId("notebook-import-input");
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Không thể đọc tệp đã chọn.",
      );
    });
  });

  it("rejects import files larger than 5 MB without reading them", async () => {
    renderNotebook(SAMPLE_ITEMS);

    const file = new File(["{}"], "huge.json", {
      type: "application/json",
    });
    Object.defineProperty(file, "size", { value: 5 * 1024 * 1024 + 1 });
    const readSpy = vi.spyOn(FileReader.prototype, "readAsText");

    const input = screen.getByTestId("notebook-import-input");
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("5 MB");
    });
    expect(readSpy).not.toHaveBeenCalled();
    readSpy.mockRestore();
  });

  it("shows skipped invalid row count on partial CSV import", async () => {
    renderNotebook([]);

    const csv = [
      "entryId,simplified,traditional,pinyinToned,hanViet,shortDefinitionVi,hskLevel,note,savedAt,updatedAt",
      "学生|學生|xue2 sheng5,学生,學生,xuéshēng,HỌC SINH,học sinh,1,,2026-12-20T10:00:00.000Z,2026-12-20T10:00:00.000Z",
      "bad|a|a,a,a,a,a,a,99,,2026-12-20T10:00:00.000Z,2026-12-20T10:00:00.000Z",
    ].join("\n");
    const file = new File([csv], "partial.csv", { type: "text/csv" });

    const input = screen.getByTestId("notebook-import-input");
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(
        "Đã bỏ qua 1 dòng không hợp lệ.",
      );
    });
    expect(screen.getByText("学生")).toBeInTheDocument();
  });
});
