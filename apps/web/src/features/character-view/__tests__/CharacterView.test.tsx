import * as React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DictionaryRepository, StrokeData } from "@sheng-ci/dictionary-core";
import { RepositoryProvider } from "@/data/repository-context";
import { AppProviders } from "@/providers/app-providers";
import { CharacterView } from "../CharacterView";
import { StrokeOrderViewer } from "../StrokeOrderViewer";

function renderWithProviders(ui: React.ReactElement) {
  return render(<AppProviders>{ui}</AppProviders>);
}

describe("CharacterView", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("sheng-ci:lang", "vi");
  });
  it("displays writing permission badge for 学 and back link to parent word", async () => {
    const onBack = vi.fn();
    renderWithProviders(
      <CharacterView char="学" parentWord="学生" onBack={onBack} />,
    );

    expect(screen.getByTestId("mizige-frame")).toHaveTextContent("学");
    expect(
      await screen.findByTestId("skill-badge-writing"),
    ).toHaveTextContent("书写 · Cần viết được");

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /Quay lại từ 学生/ }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("displays recognition-only permission badge for 家", async () => {
    renderWithProviders(
      <CharacterView char="家" parentWord="大家" onBack={() => {}} />,
    );

    expect(
      await screen.findByTestId("skill-badge-recognition"),
    ).toHaveTextContent("认读 · Chỉ cần nhận mặt");
    expect(screen.queryByTestId("skill-badge-writing")).not.toBeInTheDocument();
  });

  it("renders static stroke grid by default and toggles cleanly to animation player", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <CharacterView char="学" parentWord="学生" onBack={() => {}} />,
    );

    const staticGrid = await screen.findByTestId("stroke-static-grid");
    expect(staticGrid).toBeInTheDocument();
    expect(
      screen.queryByTestId("stroke-animation-player"),
    ).not.toBeInTheDocument();

    const animateBtn = screen.getByRole("button", { name: "Xem hoạt ảnh" });
    await user.click(animateBtn);

    expect(
      await screen.findByTestId("stroke-animation-player"),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("stroke-static-grid")).not.toBeInTheDocument();

    const staticBtn = screen.getByRole("button", { name: "Xem tĩnh" });
    await user.click(staticBtn);

    expect(await screen.findByTestId("stroke-static-grid")).toBeInTheDocument();
  });

  it("renders fallback glyph and unavailable message when stroke data is missing for 𠮷", async () => {
    renderWithProviders(
      <CharacterView char="𠮷" parentWord="𠮷" onBack={() => {}} />,
    );

    expect(screen.getByTestId("mizige-frame")).toHaveTextContent("𠮷");
    expect(
      await screen.findByText("Chưa có dữ liệu nét viết cho chữ này."),
    ).toBeInTheDocument();
  });

  it("renders h2 with lang=zh-Hans and pads back row when inSheet is true", async () => {
    renderWithProviders(
      <CharacterView char="学" parentWord="学生" inSheet onBack={() => {}} />,
    );

    const heading = screen.getByRole("heading", { level: 2, name: "学" });
    expect(heading).toHaveAttribute("lang", "zh-Hans");
    expect(
      screen.getByRole("button", { name: /Quay lại từ 学生/ }).parentElement?.className,
    ).toContain("pr-11");
  });

  it("honors explicit coordSystem prop on StrokeOrderViewer even when y >= 0", () => {
    const positiveYStroke: StrokeData = {
      char: "一",
      strokes: ["M 100 500 L 900 500"],
      medians: [[[100, 500], [900, 500]]],
    };

    const { container, rerender } = renderWithProviders(
      <StrokeOrderViewer char="一" strokeData={positiveYStroke} coordSystem="mmah" />,
    );
    expect(container.querySelector("g[transform]")).toHaveAttribute(
      "transform",
      "scale(1, -1) translate(0, -900)",
    );

    const negativeYStroke: StrokeData = {
      char: "一",
      strokes: ["M 100 500 L 900 500"],
      medians: [[[100, -10], [900, -10]]],
    };
    rerender(
      <AppProviders>
        <StrokeOrderViewer char="一" strokeData={negativeYStroke} coordSystem="upright" />
      </AppProviders>,
    );
    expect(container.querySelector("g[transform]")).toBeNull();
  });

  it("shows offline notice on network error and missing notice when getCharacter returns null", async () => {
    const offlineRepo: DictionaryRepository = {
      mode: "supabase",
      search: vi.fn(),
      getEntry: vi.fn(),
      getEntriesByIds: vi.fn(),
      getCharacter: vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
      submitReport: vi.fn(),
    };

    const { rerender } = render(
      <AppProviders>
        <RepositoryProvider repository={offlineRepo}>
          <CharacterView char="学" parentWord="学生" onBack={() => {}} />
        </RepositoryProvider>
      </AppProviders>,
    );

    expect(await screen.findByTestId("character-offline-notice")).toHaveTextContent(
      "Bạn đang ngoại tuyến",
    );
    expect(screen.getByTestId("mizige-frame")).toHaveTextContent("学");

    const missingRepo: DictionaryRepository = {
      ...offlineRepo,
      getCharacter: vi.fn(async () => null),
    };
    rerender(
      <AppProviders>
        <RepositoryProvider repository={missingRepo}>
          <CharacterView char="生" parentWord="学生" onBack={() => {}} />
        </RepositoryProvider>
      </AppProviders>,
    );

    expect(await screen.findByTestId("character-missing-notice")).toBeInTheDocument();
    expect(screen.getByTestId("mizige-frame")).toHaveTextContent("生");
  });
});
