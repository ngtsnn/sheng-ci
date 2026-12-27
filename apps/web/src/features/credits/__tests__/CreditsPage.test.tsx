import { describe, expect, it, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { AppProviders } from "@/providers/app-providers";
import { CreditsPage } from "../CreditsPage";

function renderCredits() {
  return render(
    <AppProviders>
      <CreditsPage />
    </AppProviders>,
  );
}

describe("CreditsPage", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("sheng-ci:lang", "vi");
  });

  it("renders the page heading and About Sheng Ci badges", () => {
    renderCredits();

    expect(
      screen.getByRole("heading", { level: 1, name: "Ghi công & Giấy phép" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Miễn phí mãi mãi")).toBeInTheDocument();
    expect(screen.getByText("Không quảng cáo")).toBeInTheDocument();
    expect(screen.getByText("Dành cho người Việt")).toBeInTheDocument();
  });

  it("displays all required D10 open data, font, and icon attributions", () => {
    renderCredits();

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

  it("renders English copy when language preference is en", () => {
    localStorage.setItem("sheng-ci:lang", "en");
    renderCredits();

    expect(
      screen.getByRole("heading", { level: 1, name: "Credits & Licenses" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Licenses & Open Data Sources" }),
    ).toBeInTheDocument();
  });
});
