"use client";

import { PropsWithChildren, createContext } from "react";

import { AppTheme, AppThemeMode, theme } from "./theme";

export const AppThemeContext = createContext<AppTheme>({
  ...theme.light,
  radius: theme.radius,
  spacing: theme.spacing,
  typography: theme.typography,
  cjkTypography: theme.cjkTypography,
  sizing: theme.sizing,
});

export function AppThemeProvider({
  children,
  mode,
}: PropsWithChildren<{ mode: AppThemeMode }>) {
  return (
    <AppThemeContext.Provider
      value={{
        ...theme[mode],
        radius: theme.radius,
        spacing: theme.spacing,
        typography: theme.typography,
        cjkTypography: theme.cjkTypography,
        sizing: theme.sizing,
      }}
    >
      {children}
    </AppThemeContext.Provider>
  );
}
