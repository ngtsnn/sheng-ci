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
      screen.getByRole("heading", { name: "Appearance" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Language" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Tiếng Việt" }));
    expect(screen.getByRole("heading", { name: "Cài đặt" })).toBeInTheDocument();
  });

  it("contains only user preferences (no data source or credits/licences)", () => {
    renderSettings();

    expect(screen.queryByText("Nguồn dữ liệu")).not.toBeInTheDocument();
    expect(screen.queryByText("Dữ liệu mẫu cục bộ")).not.toBeInTheDocument();
    expect(screen.queryByText("Supabase trực tuyến")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Giấy phép & Nguồn dữ liệu mở"),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/CC-CEDICT/i)).not.toBeInTheDocument();
  });
});
