import { describe, expect, it, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AppProviders } from "@/providers/app-providers";
import { SettingsPage } from "../SettingsPage";

function renderSettings() {
  return render(
    <AppProviders>
      <SettingsPage />
    </AppProviders>,
  );
}

describe("SettingsPage", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("sheng-ci:lang", "vi");
    document.documentElement.classList.remove("dark");
    document.documentElement.lang = "vi";
  });

  it("switches theme preference and updates .dark on documentElement", async () => {
    const user = userEvent.setup();
    renderSettings();

    const darkButton = screen.getByRole("button", { name: "Tối" });
    const lightButton = screen.getByRole("button", { name: "Sáng" });
    const systemButton = screen.getByRole("button", { name: "Theo hệ thống" });

    expect(systemButton).toHaveAttribute("aria-pressed", "true");

    await user.click(darkButton);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(darkButton).toHaveAttribute("aria-pressed", "true");

    await user.click(lightButton);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(lightButton).toHaveAttribute("aria-pressed", "true");
  });

  it("switches language to English and back to Vietnamese", async () => {
    const user = userEvent.setup();
    renderSettings();

    expect(screen.getByRole("heading", { name: "Cài đặt" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "English" }));
    expect(
      screen.getByRole("heading", { name: "Settings" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Licenses & Open Data Sources" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Tiếng Việt" }));
    expect(screen.getByRole("heading", { name: "Cài đặt" })).toBeInTheDocument();
  });

  it("displays all required D10 open data, font, and icon attributions", () => {
    renderSettings();

    const requiredTerms = [
      /CC-CEDICT/i,
      /CVDICT/i,
      /Unihan/i,
      /Arphic/i,
      /SIL OFL/i,
      /Lucide/i,
    ];

    for (const term of requiredTerms) {
      expect(screen.getAllByText(term).length).toBeGreaterThan(0);
    }

    expect(screen.getAllByText(/CC BY-SA/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/LXGW WenKai SC/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Noto Serif SC/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Noto Sans SC/i)).toBeInTheDocument();
    expect(screen.getByText(/Inter/i)).toBeInTheDocument();
  });
});
