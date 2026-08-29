export const theme = {
  light: {
    colors: {
      accent: "#006FEE",
      accentForeground: "#FFFFFF",
      background: "#F4F4F5",
      backgroundSecondary: "#ECEDEF",
      border: "#E4E4E7",
      danger: "#F31260",
      dangerForeground: "#FFFFFF",
      default: "#F1F1F3",
      defaultForeground: "#18181B",
      field: "#FFFFFF",
      fieldPlaceholder: "#71717A",
      focus: "#006FEE",
      foreground: "#18181B",
      muted: "#71717A",
      separator: "#E4E4E7",
      success: "#17C964",
      successForeground: "#18181B",
      surface: "#FFFFFF",
      surfaceForeground: "#18181B",
      warning: "#F5A524",
      warningForeground: "#18181B"
    }
  },
  dark: {
    colors: {
      accent: "#338EF7",
      accentForeground: "#FFFFFF",
      background: "#0B0B0F",
      backgroundSecondary: "#18181B",
      border: "#27272A",
      danger: "#F31260",
      dangerForeground: "#FFFFFF",
      default: "#27272A",
      defaultForeground: "#FAFAFA",
      field: "#27272A",
      fieldPlaceholder: "#A1A1AA",
      focus: "#338EF7",
      foreground: "#FAFAFA",
      muted: "#A1A1AA",
      separator: "#27272A",
      success: "#17C964",
      successForeground: "#18181B",
      surface: "#18181B",
      surfaceForeground: "#FAFAFA",
      warning: "#F5A524",
      warningForeground: "#18181B"
    }
  },
  radius: {
    xs: 2,
    sm: 4,
    md: 6,
    lg: 8,
    xl: 12,
    "2xl": 16
  },
  spacing: {
    1: 4,
    2: 8,
    3: 12,
    4: 16,
    5: 20,
    6: 24,
    8: 32,
    10: 40,
    12: 48
  },
  typography: {
    fontWeights: {
      regular: "400",
      medium: "500",
      semibold: "600",
      bold: "700"
    },
    lineHeights: {
      xs: 16,
      sm: 20,
      md: 24,
      lg: 28,
      xl: 34
    },
    sizes: {
      xs: 12,
      sm: 14,
      md: 16,
      lg: 20,
      xl: 28
    }
  }
} as const;

export type AppThemeMode = keyof Pick<typeof theme, "light" | "dark">;
export type AppTheme = (typeof theme)[AppThemeMode] &
  Pick<typeof theme, "radius" | "spacing" | "typography">;
