import { use } from "react";

import { AppThemeContext } from "@/theme/theme-context";

export function useAppTheme() {
  return use(AppThemeContext);
}
