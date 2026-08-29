"use client";

import { PropsWithChildren, createContext } from "react";

import { AppTheme, AppThemeMode, theme } from "./theme";

export const AppThemeContext = createContext<AppTheme>({
  ...theme.light,
  radius: theme.radius,
  spacing: theme.spacing,
  typography: theme.typography,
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
      }}
    >
      {children}
    </AppThemeContext.Provider>
  );
}
