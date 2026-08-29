import { QueryClientProvider } from "@tanstack/react-query";
import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { PropsWithChildren, useMemo } from "react";
import { useColorScheme } from "react-native";
import { I18nextProvider } from "react-i18next";

import i18n from "@/i18n";
import { queryClient } from "@/services/query-client";
import { theme } from "@/theme/theme";
import { AppThemeProvider } from "@/theme/theme-context";

export function AppProvider({ children }: PropsWithChildren) {
  const colorScheme = useColorScheme();
  const mode = colorScheme === "dark" ? "dark" : "light";

  const navigationTheme = useMemo(() => {
    const baseTheme = mode === "dark" ? DarkTheme : DefaultTheme;
    const colors = theme[mode].colors;

    return {
      ...baseTheme,
      colors: {
        ...baseTheme.colors,
        background: colors.background,
        border: colors.border,
        card: colors.surface,
        notification: colors.danger,
        primary: colors.accent,
        text: colors.foreground,
      },
    };
  }, [mode]);

  return (
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <AppThemeProvider mode={mode}>
          <ThemeProvider value={navigationTheme}>
            {children}
            <StatusBar style={mode === "dark" ? "light" : "dark"} />
          </ThemeProvider>
        </AppThemeProvider>
      </QueryClientProvider>
    </I18nextProvider>
  );
}
