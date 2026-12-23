import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  DICTIONARY_FIXTURES,
  type DictionaryRepository,
} from "@sheng-ci/dictionary-core";
import { RepositoryProvider } from "@/data/repository-context";
import { AppProviders } from "@/providers/app-providers";
import { ReportErrorDialog } from "../ReportErrorDialog";

const SAMPLE_ENTRY = DICTIONARY_FIXTURES[0]!;
const SECOND_ENTRY = DICTIONARY_FIXTURES[1]!;

function createMockRepository(
  submitReport: DictionaryRepository["submitReport"],
): DictionaryRepository {
  return {
    mode: "fixture",
    search: vi.fn(),
    getEntry: vi.fn(),
    getEntriesByIds: vi.fn(),
    getCharacter: vi.fn(),
    submitReport,
  };
}

function renderDialog(
  repository: DictionaryRepository,
  props: {
    entry: typeof SAMPLE_ENTRY | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
  },
) {
  return render(
    <AppProviders>
      <RepositoryProvider repository={repository}>
        <ReportErrorDialog {...props} />
      </RepositoryProvider>
    </AppProviders>,
  );
}

describe("ReportErrorDialog", () => {
  beforeEach(() => {
    localStorage.setItem("sheng-ci:lang", "vi");
  });

  it("opens for an entry, selects category, types note, and submits successfully", async () => {
    const user = userEvent.setup();
    const submitReport = vi.fn().mockResolvedValue({ ok: true, id: "rep-1" });
    const onOpenChange = vi.fn();
    const repo = createMockRepository(submitReport);

    renderDialog(repo, {
      entry: SAMPLE_ENTRY,
      open: true,
      onOpenChange,
    });

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(SAMPLE_ENTRY.simplified)).toBeInTheDocument();
    expect(screen.getByText(SAMPLE_ENTRY.pinyinToned)).toBeInTheDocument();

    await user.click(screen.getByLabelText("Âm Hán-Việt sai hoặc thiếu"));

    const noteText = "Nên ghi rõ thêm nguồn tham khảo.";
    const textarea = screen.getByLabelText("Mô tả chi tiết (tuỳ chọn)");
    await user.type(textarea, noteText);
    const counter = screen.getByText(`${noteText.length} / 1000`);
    expect(counter).toBeInTheDocument();
    expect(counter).not.toHaveAttribute("aria-live");
    expect(textarea).toHaveAttribute("aria-describedby", counter.id);

    await user.click(screen.getByRole("button", { name: "Gửi báo lỗi" }));

    await waitFor(() => {
      expect(submitReport).toHaveBeenCalledWith(
        {
          entryId: SAMPLE_ENTRY.id,
          category: "han_viet",
          note: noteText,
        },
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
      );
    });

    expect(screen.getByRole("status")).toHaveTextContent(
      "Đã ghi nhận báo lỗi. Cảm ơn bạn!",
    );

    const closeButtons = screen.getAllByRole("button", { name: "Đóng" });
    await user.click(closeButtons[0]!);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("handles server error gracefully and preserves note text for retry", async () => {
    const user = userEvent.setup();
    const submitReport = vi
      .fn()
      .mockRejectedValueOnce(new Error("Network failure"))
      .mockResolvedValueOnce({ ok: true, id: "rep-2" });
    const repo = createMockRepository(submitReport);

    renderDialog(repo, {
      entry: SAMPLE_ENTRY,
      open: true,
      onOpenChange: vi.fn(),
    });

    await user.click(screen.getByLabelText("Pinyin hoặc thanh điệu sai"));
    const noteText = "Thanh điệu của chữ thứ hai chưa chính xác.";
    const textarea = screen.getByLabelText("Mô tả chi tiết (tuỳ chọn)");
    await user.type(textarea, noteText);

    await user.click(screen.getByRole("button", { name: "Gửi báo lỗi" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Chưa gửi được báo lỗi. Vui lòng thử lại.",
      );
    });

    expect(textarea).toHaveValue(noteText);
    expect(
      screen.getByRole("radio", { name: "Pinyin hoặc thanh điệu sai" }),
    ).toBeChecked();

    await user.click(screen.getByRole("button", { name: "Gửi báo lỗi" }));

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(
        "Đã ghi nhận báo lỗi. Cảm ơn bạn!",
      );
    });
    expect(submitReport).toHaveBeenCalledTimes(2);
  });

  it("resets form state when opened for a different entry", async () => {
    const user = userEvent.setup();
    const repo = createMockRepository(vi.fn().mockResolvedValue({ ok: true }));
    const onOpenChange = vi.fn();

    const { rerender } = renderDialog(repo, {
      entry: SAMPLE_ENTRY,
      open: true,
      onOpenChange,
    });

    await user.click(screen.getByLabelText("Lỗi khác"));
    await user.type(
      screen.getByLabelText("Mô tả chi tiết (tuỳ chọn)"),
      "Ghi chú cũ",
    );

    rerender(
      <AppProviders>
        <RepositoryProvider repository={repo}>
          <ReportErrorDialog
            entry={SECOND_ENTRY}
            open={true}
            onOpenChange={onOpenChange}
          />
        </RepositoryProvider>
      </AppProviders>,
    );

    expect(screen.getByText(SECOND_ENTRY.simplified)).toBeInTheDocument();
    expect(screen.getByLabelText("Mô tả chi tiết (tuỳ chọn)")).toHaveValue("");
    expect(
      screen.getByRole("radio", { name: "Nghĩa tiếng Việt chưa đúng" }),
    ).toBeChecked();
  });

  it("aborts and ignores stale submission when entry changes mid-request", async () => {
    const user = userEvent.setup();
    let capturedSignal: AbortSignal | undefined;
    let resolveFirst!: (val: { ok: boolean; id?: string }) => void;

    const submitReport = vi.fn().mockImplementation(
      (_payload, opts?: { signal?: AbortSignal }) => {
        capturedSignal = opts?.signal;
        return new Promise<{ ok: boolean; id?: string }>((resolve) => {
          resolveFirst = resolve;
        });
      },
    );
    const repo = createMockRepository(submitReport);
    const onOpenChange = vi.fn();

    const { rerender } = renderDialog(repo, {
      entry: SAMPLE_ENTRY,
      open: true,
      onOpenChange,
    });

    await user.click(screen.getByRole("button", { name: "Gửi báo lỗi" }));
    expect(capturedSignal?.aborted).toBe(false);

    rerender(
      <AppProviders>
        <RepositoryProvider repository={repo}>
          <ReportErrorDialog
            entry={SECOND_ENTRY}
            open={true}
            onOpenChange={onOpenChange}
          />
        </RepositoryProvider>
      </AppProviders>,
    );

    expect(capturedSignal?.aborted).toBe(true);

    resolveFirst({ ok: true, id: "stale-report" });
    await waitFor(() => {
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Gửi báo lỗi" }),
      ).toBeInTheDocument();
    });
  });
});
