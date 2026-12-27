import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  act,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router";
import {
  DICTIONARY_FIXTURES,
  searchFixtures,
  type DictionaryRepository,
} from "@sheng-ci/dictionary-core";
import { RepositoryProvider } from "@/data/repository-context";
import { AppProviders } from "@/providers/app-providers";
import { LocalFixtureDictionaryRepository } from "@/data/fixture-repository";
import { SearchPage, type SearchPageProps } from "../SearchPage";
import { FIRST_RUN_DISMISSED_KEY } from "../first-run-storage";
import { SEARCH_HISTORY_STORAGE_KEY } from "../search-history";

function renderSearchPage(options?: {
  initialEntry?: string;
  repository?: DictionaryRepository;
  props?: SearchPageProps;
}) {
  const initialEntry = options?.initialEntry ?? "/";
  const content = (
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/" element={<SearchPage {...options?.props} />} />
        <Route path="/word/:id" element={<div>Word Detail Page</div>} />
        <Route path="/notebook" element={<div>Notebook Page</div>} />
      </Routes>
    </MemoryRouter>
  );

  return render(
    <AppProviders>
      {options?.repository ? (
        <RepositoryProvider repository={options.repository}>
          {content}
        </RepositoryProvider>
      ) : (
        content
      )}
    </AppProviders>,
  );
}

function createMockRepo(
  overrides?: Partial<DictionaryRepository>,
): DictionaryRepository {
  return {
    mode: "supabase",
    search: vi.fn(async (query, opts) =>
      searchFixtures(query, DICTIONARY_FIXTURES, opts?.limit ?? 20),
    ),
    getEntry: vi.fn(async () => null),
    getEntriesByIds: vi.fn(async () => []),
    getCharacter: vi.fn(async () => null),
    submitReport: vi.fn(async () => ({ ok: true })),
    ...overrides,
  };
}

describe("SearchPage", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem("sheng-ci:lang", "vi");
    vi.stubEnv("VITE_SEARCH_DEBOUNCE_MS", "0");
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("triggers search for 1-char CJK hanzi ('学') but NOT for 1-char Latin ('a')", async () => {
    const mockRepo = createMockRepo();
    renderSearchPage({ repository: mockRepo });

    const input = screen.getByRole("searchbox");

    // 1 Latin char -> no network search, shows minLengthLatin hint
    fireEvent.change(input, { target: { value: "a" } });
    expect(
      screen.getByText("Nhập ít nhất 2 ký tự Latin để tìm kiếm."),
    ).toBeInTheDocument();
    expect(mockRepo.search).not.toHaveBeenCalled();

    // 1 CJK char -> eligible and triggers search immediately (debounce 0)
    fireEvent.change(input, { target: { value: "学" } });
    await waitFor(() => {
      expect(mockRepo.search).toHaveBeenCalledWith(
        "学",
        expect.objectContaining({ limit: 20 }),
      );
    });
    expect(await screen.findByText("学生")).toBeInTheDocument();
  });

  it("finds entries by toneless pinyin, Vietnamese gloss, and shows amber indicator on unverified entries with NO verdict card", async () => {
    const mockRepo = createMockRepo();
    renderSearchPage({ repository: mockRepo });

    const input = screen.getByRole("searchbox");

    // Toneless pinyin
    fireEvent.change(input, { target: { value: "xuesheng" } });
    expect(await screen.findByText("学生")).toBeInTheDocument();
    expect(screen.getByText("xuéshēng")).toBeInTheDocument();
    // D4: never show verdict card in search rows
    expect(screen.queryByText("Cùng nghĩa Hán-Việt")).not.toBeInTheDocument();
    expect(screen.queryByText("Cẩn thận nghĩa khác")).not.toBeInTheDocument();
    // D2: never show frequencyRank (180 for 学生)
    expect(screen.queryByText(/\b180\b/)).not.toBeInTheDocument();

    // Vietnamese folded query
    fireEvent.change(input, { target: { value: "hoc sinh" } });
    expect(await screen.findByText("学生")).toBeInTheDocument();

    // Unverified entry ("蜻蜓") shows amber unverified indicator and no verdict card
    fireEvent.change(input, { target: { value: "蜻蜓" } });
    expect(await screen.findByText("蜻蜓")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Chưa kiểm duyệt" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Cùng nghĩa Hán-Việt")).not.toBeInTheDocument();
    expect(screen.queryByText("Không có cầu Hán-Việt")).not.toBeInTheDocument();
  });

  it("renders D9 first-run card on empty history and persists dismissal", () => {
    const { unmount } = renderSearchPage();

    expect(screen.getByText("Chào mừng đến với Sheng Ci")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Bắt đầu tra từ" }));

    expect(
      screen.queryByText("Chào mừng đến với Sheng Ci"),
    ).not.toBeInTheDocument();
    expect(window.localStorage.getItem(FIRST_RUN_DISMISSED_KEY)).toBe("1");

    unmount();

    // Remains dismissed after remount
    renderSearchPage();
    expect(
      screen.queryByText("Chào mừng đến với Sheng Ci"),
    ).not.toBeInTheDocument();
  });

  it("renders D5 offline state with link to /notebook", async () => {
    const mockRepo = createMockRepo({
      search: vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    });
    renderSearchPage({ repository: mockRepo });

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "xuesheng" },
    });

    expect(await screen.findByText("Bạn đang ngoại tuyến")).toBeInTheDocument();
    const notebookLink = screen.getByRole("link", { name: /Mở Sổ tay/i });
    expect(notebookLink).toHaveAttribute("href", "/notebook");
  });

  it("renders D5 error state with working retry button", async () => {
    const searchFn = vi
      .fn<DictionaryRepository["search"]>()
      .mockRejectedValueOnce(new Error("Internal server error"))
      .mockResolvedValueOnce(searchFixtures("学生", DICTIONARY_FIXTURES, 20));
    const mockRepo = createMockRepo({ search: searchFn });
    renderSearchPage({ repository: mockRepo });

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "学生" },
    });

    expect(
      await screen.findByText("Không thể tải kết quả"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }));
    expect(await screen.findByText("学生")).toBeInTheDocument();
    expect(searchFn).toHaveBeenCalledTimes(2);
  });

  it("renders D5 no-results state with Hanzii and Google external handoff links", async () => {
    const mockRepo = createMockRepo({
      search: vi.fn<DictionaryRepository["search"]>(async (query) => ({
        items: [],
        total: 0,
        query,
        queryNorm: query,
        queryKind: "vietnamese",
        source: "supabase",
      })),
    });
    renderSearchPage({ repository: mockRepo });

    const query = "zzznotfound";
    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: query },
    });

    expect(
      await screen.findByText(`Không tìm thấy "${query}"`),
    ).toBeInTheDocument();

    const hanziiLink = screen.getByRole("link", { name: /Tra trên Hanzii/i });
    expect(hanziiLink).toHaveAttribute(
      "href",
      `https://hanzii.net/search/word/${encodeURIComponent(query)}?hl=vi`,
    );
    expect(hanziiLink).toHaveAttribute("target", "_blank");
    expect(hanziiLink).toHaveAttribute("rel", "noopener noreferrer");

    const googleLink = screen.getByRole("link", { name: /Tìm trên Google/i });
    expect(googleLink).toHaveAttribute(
      "href",
      `https://www.google.com/search?q=${encodeURIComponent(`${query} tiếng trung nghĩa`)}`,
    );
    expect(googleLink).toHaveAttribute("target", "_blank");
    expect(googleLink).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("shows slow bar after 2s and aborts in-flight request when clicking Bỏ qua", async () => {
    vi.useFakeTimers();

    let capturedSignal: AbortSignal | undefined;
    const mockRepo = createMockRepo({
      search: vi.fn<DictionaryRepository["search"]>((_query, opts) => {
        capturedSignal = opts?.signal as AbortSignal | undefined;
        return new Promise((_resolve, reject) => {
          opts?.signal?.addEventListener?.("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        });
      }),
    });

    renderSearchPage({ repository: mockRepo });

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "学生" },
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1999);
    });
    expect(
      screen.queryByText("Vẫn đang tìm trên máy chủ..."),
    ).not.toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10);
    });
    expect(
      screen.getByText("Vẫn đang tìm trên máy chủ..."),
    ).toBeInTheDocument();

    const skipButton = screen.getByRole("button", { name: "Bỏ qua" });
    fireEvent.click(skipButton);

    expect(capturedSignal?.aborted).toBe(true);
    expect(
      screen.queryByText("Vẫn đang tìm trên máy chủ..."),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("Không thể tải kết quả"),
    ).not.toBeInTheDocument();
  });

  it("records raw typed query to search history when opening a result and allows clearing", async () => {
    const onSelectEntry = vi.fn();
    const mockRepo = createMockRepo();
    renderSearchPage({
      repository: mockRepo,
      props: { onSelectEntry },
    });

    const input = screen.getByRole("searchbox");
    fireEvent.change(input, { target: { value: "XueSheng" } });

    const row = await screen.findByRole("button", { name: /学生/ });
    fireEvent.click(row);

    expect(onSelectEntry).toHaveBeenCalledTimes(1);
    expect(
      JSON.parse(window.localStorage.getItem(SEARCH_HISTORY_STORAGE_KEY) ?? "[]"),
    ).toEqual(["XueSheng"]);

    // Clear search input to view history
    fireEvent.click(screen.getByRole("button", { name: "Xoá từ khoá tìm kiếm" }));
    expect(screen.getByText("Tìm kiếm gần đây")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "XueSheng" })).toBeInTheDocument();

    // Clear all history
    fireEvent.click(screen.getByRole("button", { name: "Xoá lịch sử" }));
    expect(screen.queryByText("Tìm kiếm gần đây")).not.toBeInTheDocument();
    expect(window.localStorage.getItem(SEARCH_HISTORY_STORAGE_KEY)).toBeNull();
  });

  it("does not expose dev fixture badge or network simulation controls", () => {
    const fixtureRepo = new LocalFixtureDictionaryRepository();
    renderSearchPage({ repository: fixtureRepo });

    expect(screen.queryByText("Dữ liệu mẫu cục bộ")).not.toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Mô phỏng" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Bình thường" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Chậm >2s" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ngoại tuyến" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Lỗi máy chủ" })).not.toBeInTheDocument();
  });

  it("exposes an sr-only h1 heading and avoids duplicate RPC on Enter after results load", async () => {
    const mockRepo = createMockRepo();
    renderSearchPage({ repository: mockRepo });

    expect(
      screen.getByRole("heading", { level: 1, name: "Tra từ" }),
    ).toBeInTheDocument();

    const input = screen.getByRole("searchbox");
    fireEvent.change(input, { target: { value: "学生" } });
    expect(await screen.findByText("学生")).toBeInTheDocument();
    expect(mockRepo.search).toHaveBeenCalledTimes(1);

    fireEvent.submit(input.closest("form")!);
    expect(mockRepo.search).toHaveBeenCalledTimes(1);
    expect(
      JSON.parse(window.localStorage.getItem(SEARCH_HISTORY_STORAGE_KEY) ?? "[]"),
    ).toEqual(["学生"]);
  });

  it("updates query when URL search param changes externally instead of overwriting it", async () => {
    function NavHelper() {
      const navigate = useNavigate();
      return (
        <button type="button" onClick={() => navigate("/")}>
          Reset Home
        </button>
      );
    }

    const mockRepo = createMockRepo();
    render(
      <AppProviders>
        <RepositoryProvider repository={mockRepo}>
          <MemoryRouter initialEntries={["/?q=学生"]}>
            <NavHelper />
            <Routes>
              <Route path="/" element={<SearchPage />} />
            </Routes>
          </MemoryRouter>
        </RepositoryProvider>
      </AppProviders>,
    );

    const input = screen.getByRole("searchbox");
    expect(input).toHaveValue("学生");

    fireEvent.click(screen.getByRole("button", { name: "Reset Home" }));
    await waitFor(() => {
      expect(input).toHaveValue("");
    });
  });
});
