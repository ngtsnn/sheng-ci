export type SemanticTone = {
  readonly bg: string;
  readonly border: string;
  readonly text: string;
  readonly icon: string;
};

export type HskTone = {
  readonly bg: string;
  readonly text: string;
  readonly border: string;
};

export const theme = {
  light: {
    colors: {
      accent: "#0E6E5A",
      accentForeground: "#FFFFFF",
      background: "#F7F8F7",
      backgroundSecondary: "#EDF0EE",
      border: "#DCE2DF",
      danger: "#B91C1C",
      dangerForeground: "#FFFFFF",
      default: "#EEF1F0",
      defaultForeground: "#141A18",
      field: "#FFFFFF",
      fieldPlaceholder: "#596360",
      focus: "#0E6E5A",
      foreground: "#141A18",
      muted: "#596360",
      separator: "#DCE2DF",
      success: "#0E6E5A",
      successForeground: "#FFFFFF",
      surface: "#FFFFFF",
      surfaceForeground: "#141A18",
      warning: "#A16207",
      warningForeground: "#FFFFFF",
    },
    verdict: {
      cognate: {
        bg: "#E8F5F1",
        border: "#9DD3C5",
        text: "#0A5C4B",
        icon: "#0E6E5A",
      },
      falseFriend: {
        bg: "#FDF0EB",
        border: "#F3BEAB",
        text: "#9C3416",
        icon: "#C2410C",
      },
      morpheme: {
        bg: "#E8F3F6",
        border: "#A3CFDC",
        text: "#0F5566",
        icon: "#0E6A80",
      },
      noRoute: {
        bg: "#F1F5F9",
        border: "#CBD5E1",
        text: "#475569",
        icon: "#566376",
      },
    },
    unverified: {
      bg: "#FEF7E6",
      border: "#EED08B",
      text: "#854D0E",
      icon: "#A16207",
    },
    offline: {
      bg: "#EEF1F0",
      border: "#CBD3D0",
      text: "#3F4A47",
      icon: "#52605C",
    },
    error: {
      bg: "#FEECEC",
      border: "#F5B8B8",
      text: "#991B1B",
      icon: "#B91C1C",
    },
    hsk: {
      band: {
        foundational: {
          bg: "#EEF2F6",
          text: "#334155",
          border: "#CBD5E1",
        },
        developmental: {
          bg: "#EEF0FB",
          text: "#3730A3",
          border: "#C7D2FE",
        },
        proficiency: {
          bg: "#F3EFFB",
          text: "#5B21B6",
          border: "#DDD6FE",
        },
      },
      level1: { bg: "#F1F5F9", text: "#334155", border: "#CBD5E1" },
      level2: { bg: "#EAEFF5", text: "#2D3B4E", border: "#C0CBD8" },
      level3: { bg: "#E2E9F2", text: "#273549", border: "#B3C2D4" },
      level4: { bg: "#EEF2FF", text: "#3730A3", border: "#C7D2FE" },
      level5: { bg: "#E0E7FF", text: "#312E81", border: "#B4C2FA" },
      level6: { bg: "#D7DFFA", text: "#2B2870", border: "#9DB0F4" },
      level7: { bg: "#F5F3FF", text: "#5B21B6", border: "#DDD6FE" },
      level8: { bg: "#EDE9FE", text: "#4C1D95", border: "#CBBFFC" },
      level9: { bg: "#E6DEFC", text: "#3B0764", border: "#BBA8F7" },
    },
  },
  dark: {
    colors: {
      accent: "#2BB594",
      accentForeground: "#062A22",
      background: "#0B0E0D",
      backgroundSecondary: "#141917",
      border: "#252E2B",
      danger: "#F87171",
      dangerForeground: "#2A0909",
      default: "#1B2220",
      defaultForeground: "#F2F5F4",
      field: "#141917",
      fieldPlaceholder: "#9AA8A3",
      focus: "#2BB594",
      foreground: "#F2F5F4",
      muted: "#9AA8A3",
      separator: "#252E2B",
      success: "#2BB594",
      successForeground: "#062A22",
      surface: "#141917",
      surfaceForeground: "#F2F5F4",
      warning: "#FBBF24",
      warningForeground: "#2A1B02",
    },
    verdict: {
      cognate: {
        bg: "#0E2922",
        border: "#1E5B4C",
        text: "#6EE7C8",
        icon: "#34D3AA",
      },
      falseFriend: {
        bg: "#331A12",
        border: "#6E3522",
        text: "#FDBA9A",
        icon: "#FB9269",
      },
      morpheme: {
        bg: "#0E252D",
        border: "#1F5466",
        text: "#7DD3E8",
        icon: "#38BDD8",
      },
      noRoute: {
        bg: "#1E252E",
        border: "#364252",
        text: "#CBD5E1",
        icon: "#94A3B8",
      },
    },
    unverified: {
      bg: "#2E2208",
      border: "#6B4E12",
      text: "#FCD34D",
      icon: "#FBBF24",
    },
    offline: {
      bg: "#1D2422",
      border: "#34403D",
      text: "#C8D2CF",
      icon: "#9CA8A4",
    },
    error: {
      bg: "#331315",
      border: "#6E262A",
      text: "#FCA5A5",
      icon: "#F87171",
    },
    hsk: {
      band: {
        foundational: {
          bg: "#1C2430",
          text: "#CBD5E1",
          border: "#334155",
        },
        developmental: {
          bg: "#1E2240",
          text: "#C7D2FE",
          border: "#373F7A",
        },
        proficiency: {
          bg: "#281D40",
          text: "#DDD6FE",
          border: "#4F3880",
        },
      },
      level1: { bg: "#1B222C", text: "#CBD5E1", border: "#323F52" },
      level2: { bg: "#212A36", text: "#D5DFEB", border: "#3A495E" },
      level3: { bg: "#273241", text: "#E2E8F0", border: "#44546B" },
      level4: { bg: "#1E2242", text: "#C7D2FE", border: "#38407D" },
      level5: { bg: "#252952", text: "#D1DAFF", border: "#434A8F" },
      level6: { bg: "#2D3161", text: "#E0E7FF", border: "#4F57A6" },
      level7: { bg: "#281D42", text: "#DDD6FE", border: "#4E3880" },
      level8: { bg: "#322352", text: "#E6E0FF", border: "#5E4396" },
      level9: { bg: "#3C2963", text: "#EDE9FE", border: "#6F4FB0" },
    },
  },
  radius: {
    xs: 2,
    sm: 4,
    md: 6,
    lg: 8,
    xl: 12,
    "2xl": 16,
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
    12: 48,
  },
  typography: {
    fontWeights: {
      regular: "400",
      medium: "500",
      semibold: "600",
      bold: "700",
    },
    lineHeights: {
      xs: 16,
      sm: 20,
      md: 24,
      lg: 28,
      xl: 34,
    },
    sizes: {
      xs: 12,
      sm: 14,
      md: 16,
      lg: 20,
      xl: 28,
    },
  },
  cjkTypography: {
    fontFamilies: {
      sans: 'Inter, system-ui, -apple-system, sans-serif',
      hanziHeadword:
        '"LXGW WenKai SC", "Noto Serif SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", serif',
      hanziInline:
        '"Noto Sans SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
      pinyin: 'Inter, "Noto Sans", system-ui, sans-serif',
    },
    hanziSizes: {
      inline: 22,
      resultRow: 32,
      detailHeadword: 44,
      characterDisplay: 96,
    },
    lineHeights: {
      vietnameseBody: 1.55,
      pinyin: 1.45,
      hanziDisplay: 1.15,
      hanziInline: 1.4,
    },
    letterSpacing: {
      pinyin: "0.02em",
    },
  },
  sizing: {
    touchTargetMin: 44,
  },
} as const;

export type AppThemeMode = keyof Pick<typeof theme, "light" | "dark">;
export type AppTheme = (typeof theme)[AppThemeMode] &
  Pick<typeof theme, "radius" | "spacing" | "typography" | "cjkTypography" | "sizing">;
export type VerdictToneKey = keyof (typeof theme)["light"]["verdict"];
export type HskBandKey = keyof (typeof theme)["light"]["hsk"]["band"];

function toKebabCase(value: string): string {
  return value.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
}

export function toCssVariables(mode: AppThemeMode): Record<string, string> {
  const modeTokens = theme[mode];
  const vars: Record<string, string> = {};

  for (const [key, value] of Object.entries(modeTokens.colors)) {
    vars[`--sc-color-${toKebabCase(key)}`] = value;
  }

  for (const [verdictKey, tone] of Object.entries(modeTokens.verdict)) {
    const prefix = `--sc-verdict-${toKebabCase(verdictKey)}`;
    for (const [prop, value] of Object.entries(tone as SemanticTone)) {
      vars[`${prefix}-${prop}`] = value;
    }
  }

  for (const [prop, value] of Object.entries(modeTokens.unverified)) {
    vars[`--sc-unverified-${prop}`] = value;
  }
  for (const [prop, value] of Object.entries(modeTokens.offline)) {
    vars[`--sc-offline-${prop}`] = value;
  }
  for (const [prop, value] of Object.entries(modeTokens.error)) {
    vars[`--sc-error-${prop}`] = value;
  }

  for (const [bandKey, tone] of Object.entries(modeTokens.hsk.band)) {
    const prefix = `--sc-hsk-band-${toKebabCase(bandKey)}`;
    for (const [prop, value] of Object.entries(tone as HskTone)) {
      vars[`${prefix}-${prop}`] = value;
    }
  }
  for (const [levelKey, tone] of Object.entries(modeTokens.hsk)) {
    if (levelKey === "band") continue;
    const prefix = `--sc-hsk-${toKebabCase(levelKey)}`;
    for (const [prop, value] of Object.entries(tone as HskTone)) {
      vars[`${prefix}-${prop}`] = value;
    }
  }

  for (const [key, value] of Object.entries(theme.radius)) {
    vars[`--sc-radius-${key}`] = `${value}px`;
  }
  for (const [key, value] of Object.entries(theme.spacing)) {
    vars[`--sc-spacing-${key}`] = `${value}px`;
  }
  for (const [key, value] of Object.entries(theme.cjkTypography.fontFamilies)) {
    vars[`--sc-font-${toKebabCase(key)}`] = value;
  }
  for (const [key, value] of Object.entries(theme.cjkTypography.hanziSizes)) {
    vars[`--sc-hanzi-size-${toKebabCase(key)}`] = `${value}px`;
  }
  for (const [key, value] of Object.entries(theme.cjkTypography.lineHeights)) {
    vars[`--sc-lh-${toKebabCase(key)}`] = String(value);
  }
  vars["--sc-ls-pinyin"] = theme.cjkTypography.letterSpacing.pinyin;
  vars["--sc-touch-target-min"] = `${theme.sizing.touchTargetMin}px`;

  return vars;
}
