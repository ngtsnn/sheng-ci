import type { Metadata } from "next";
import type { ReactNode } from "react";

import { theme } from "@sheng-ci/theme";

export const metadata: Metadata = {
  title: "Sheng Ci",
  description: "生词 — new words. A Chinese-language learning app.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body
        style={{
          backgroundColor: theme.light.colors.background,
          color: theme.light.colors.foreground,
          fontFamily: "system-ui, sans-serif",
          margin: 0,
        }}
      >
        {children}
      </body>
    </html>
  );
}
