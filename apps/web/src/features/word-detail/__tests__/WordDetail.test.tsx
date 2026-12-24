import * as React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, beforeEach, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router";
import {
  DICTIONARY_FIXTURES,
  type DictionaryEntry,
  type DictionaryRepository,
} from "@sheng-ci/dictionary-core";
import { RepositoryProvider } from "@/data/repository-context";
import { AppProviders } from "@/providers/app-providers";
import { WordDetail } from "../WordDetail";
import { WordDetailPage } from "../WordDetailPage";

function findEntry(simplified: string): DictionaryEntry {
  const found = DICTIONARY_FIXTURES.find((e) => e.simplified === simplified);
  if (!found) {
    throw new Error(`Missing fixture entry: ${simplified}`);
  }
  return found;
}

function renderWithProviders(ui: React.ReactElement) {
  return render(<AppProviders>{ui}</AppProviders>);
}

describe("WordDetail", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("sheng-ci:lang", "vi");
  });

  it("renders Jade cognate verdict card for 学生", () => {
    const entry = findEntry("学生");
    renderWithProviders(<WordDetail entry={entry} mode="page" />);

    const card = screen.getByTestId("han-viet-verdict-card");
    expect(card).toHaveAttribute("data-verdict-type", "cognate");
    expect(card).toHaveTextContent("HỌC SINH");
    expect(card).toHaveTextContent("Cùng nghĩa Hán-Việt");
    expect(screen.queryByTestId("unverified-banner")).not.toBeInTheDocument();
  });

  it("renders Coral false-friend verdict card for 大家 warning against 'người giàu'", () => {
    const entry = findEntry("大家");
    renderWithProviders(<WordDetail entry={entry} mode="page" />);

    const card = screen.getByTestId("han-viet-verdict-card");
    expect(card).toHaveAttribute("data-verdict-type", "false_friend");
    expect(card).toHaveTextContent("ĐẠI GIA");
    expect(card).toHaveTextContent("Cẩn thận nghĩa khác");
    expect(card.textContent?.toLowerCase()).toContain("người giàu");
    expect(card.className).toContain("#FFF0EB");
  });

  it("renders neutral no_route verdict card for 玩", () => {
    const entry = findEntry("玩");
    renderWithProviders(<WordDetail entry={entry} mode="page" />);

    const card = screen.getByTestId("han-viet-verdict-card");
    expect(card).toHaveAttribute("data-verdict-type", "no_route");
    expect(card).toHaveTextContent("Không có cầu Hán-Việt");
    expect(card).toHaveTextContent("NGOẠN");
  });

  it("strictly hides verdict card and shows amber UnverifiedBanner for unverified 蜻蜓 even with an attached verdict", () => {
    const base = findEntry("蜻蜓");
    const tampered: DictionaryEntry = {
      ...base,
      isVerified: false,
      verdict: {
        type: "cognate",
        hanViet: "THANH ĐÌNH",
        summaryVi: "SHOULD NEVER APPEAR",
        summaryEn: "SHOULD NEVER APPEAR",
      },
    };

    renderWithProviders(<WordDetail entry={tampered} mode="page" />);

    expect(screen.queryByTestId("han-viet-verdict-card")).not.toBeInTheDocument();
    expect(screen.queryByText("SHOULD NEVER APPEAR")).not.toBeInTheDocument();

    const banner = screen.getByTestId("unverified-banner");
    expect(banner).toBeInTheDocument();
    expect(banner).toHaveTextContent("Chưa kiểm duyệt");
    expect(banner.className).toContain("#FEF4E1");
  });

  it("never renders frequencyRank anywhere in the DOM", () => {
    const entry: DictionaryEntry = {
      ...findEntry("学生"),
      frequencyRank: 987654,
    };

    const { container } = renderWithProviders(
      <WordDetail entry={entry} mode="page" />,
    );

    expect(container.textContent).not.toContain("987654");
    expect(container.textContent).not.toContain("frequencyRank");
  });

  it("splits supplementary-plane character 𠮷 into 1 tappable chip and opens CharacterView", async () => {
    const user = userEvent.setup();
    const entry = findEntry("𠮷");

    renderWithProviders(<WordDetail entry={entry} mode="page" />);

    const chipContainer = screen.getByTestId("character-chips");
    const chips = within(chipContainer).getAllByTestId("character-chip");
    expect(chips).toHaveLength(1);
    expect(chips[0]).toHaveTextContent("𠮷");

    await user.click(chips[0]!);

    const charView = await screen.findByTestId("character-view");
    expect(charView).toHaveAttribute("data-character", "𠮷");
    expect(screen.getByText("U+20BB7")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Quay lại từ 𠮷/ }),
    ).toBeInTheDocument();
  });

  it("pushes CharacterView inside WordDetail when tapping 学 inside 学生 and returns cleanly on back", async () => {
    const user = userEvent.setup();
    const entry = findEntry("学生");

    renderWithProviders(<WordDetail entry={entry} mode="sheet" />);

    const chipContainer = screen.getByTestId("character-chips");
    const xueChip = within(chipContainer).getByRole("button", { name: "学" });
    await user.click(xueChip);

    const charView = await screen.findByTestId("character-view");
    expect(charView).toHaveAttribute("data-character", "学");

    const backButton = screen.getByRole("button", { name: /Quay lại từ 学生/ });
    expect(backButton).toHaveFocus();
    await user.click(backButton);

    expect(screen.getByTestId("word-detail")).toHaveAttribute(
      "data-entry-id",
      entry.id,
    );
    expect(screen.queryByTestId("character-view")).not.toBeInTheDocument();
    expect(
      within(screen.getByTestId("character-chips")).getByRole("button", {
        name: "学",
      }),
    ).toHaveFocus();
  });

  it("toggles saved state offline when tapping Lưu vào Sổ tay", async () => {
    const user = userEvent.setup();
    const entry = findEntry("学生");

    renderWithProviders(<WordDetail entry={entry} mode="page" />);

    const saveButton = screen.getByRole("button", { name: "Lưu vào Sổ tay" });
    expect(saveButton).toHaveAttribute("aria-pressed", "false");

    await user.click(saveButton);

    const savedButton = await screen.findByRole("button", {
      name: "Đã lưu trong Sổ tay",
    });
    expect(savedButton).toHaveAttribute("aria-pressed", "true");

    await user.click(savedButton);

    expect(
      await screen.findByRole("button", { name: "Lưu vào Sổ tay" }),
    ).toHaveAttribute("aria-pressed", "false");
  });

  it("supports headingLevel=2 and sets lang attributes on simplified and traditional text", () => {
    const entry = findEntry("学生");
    renderWithProviders(<WordDetail entry={entry} mode="sheet" headingLevel={2} />);

    const heading = screen.getByRole("heading", { level: 2, name: "学生" });
    expect(heading).toHaveAttribute("lang", "zh-Hans");
    if (entry.traditional && entry.traditional !== entry.simplified) {
      expect(screen.getByText(entry.traditional)).toHaveAttribute("lang", "zh-Hant");
    }
  });

  it("shows offline notice in WordDetailPage when getEntry throws a network TypeError", async () => {
    const offlineRepo: DictionaryRepository = {
      mode: "supabase",
      search: vi.fn(),
      getEntry: vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
      getEntriesByIds: vi.fn(async () => []),
      getCharacter: vi.fn(async () => null),
      submitReport: vi.fn(),
    };

    render(
      <AppProviders>
        <RepositoryProvider repository={offlineRepo}>
          <MemoryRouter initialEntries={["/word/test-id"]}>
            <Routes>
              <Route path="/word/:entryId" element={<WordDetailPage />} />
            </Routes>
          </MemoryRouter>
        </RepositoryProvider>
      </AppProviders>,
    );

    expect(
      await screen.findByRole("heading", { name: "Bạn đang ngoại tuyến" }),
    ).toBeInTheDocument();
  });
});
