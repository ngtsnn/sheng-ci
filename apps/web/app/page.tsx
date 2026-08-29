import { createI18n, resolveLanguage } from "@sheng-ci/i18n";
import { theme } from "@sheng-ci/theme";
import { headers } from "next/headers";

export default async function HomePage() {
  const acceptLanguage = (await headers()).get("accept-language");
  const i18n = createI18n({ language: resolveLanguage(acceptLanguage) });
  const { colors, spacing, typography } = { ...theme.light, ...theme };

  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: spacing[6] }}>
      <h1 style={{ fontSize: typography.sizes.xl, lineHeight: `${typography.lineHeights.xl}px` }}>
        {i18n.t("home.title")}
      </h1>
      <p style={{ color: colors.muted, fontSize: typography.sizes.sm }}>
        {i18n.t("home.subtitle")}
      </p>
      <p style={{ color: colors.muted, fontSize: typography.sizes.sm }}>
        Shared packages resolved: <code>@sheng-ci/theme</code>, <code>@sheng-ci/i18n</code>.
        API health: <a href="/api/health">/api/health</a>
      </p>
    </main>
  );
}
