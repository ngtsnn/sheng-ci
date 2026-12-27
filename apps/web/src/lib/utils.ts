import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function getHskBandStyle(
  level: number | null,
  isDark = false,
): { bg: string; text: string; border: string } {
  if (level === null) {
    return isDark
      ? { bg: "#1E2529", text: "#C5D0D6", border: "#354147" }
      : { bg: "#EEF1F3", text: "#434E54", border: "#CBD3D7" };
  }
  if (level <= 3) {
    // Foundational: cool slate-blue
    return isDark
      ? { bg: "#12263A", text: "#9DD0FA", border: "#264B70" }
      : { bg: "#EBF4FC", text: "#144B78", border: "#BBD6EE" };
  }
  if (level <= 6) {
    // Developmental: indigo
    return isDark
      ? { bg: "#1F2040", text: "#C2C6FA", border: "#3D407A" }
      : { bg: "#EEF0FC", text: "#2F3585", border: "#C4C8EE" };
  }
  // Proficiency 7–9: violet
  return isDark
    ? { bg: "#2B1B3B", text: "#DFBEFA", border: "#543673" }
    : { bg: "#F4EEFA", text: "#5B2985", border: "#D5BEEA" };
}
