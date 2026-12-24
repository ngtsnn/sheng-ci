import { normalizeNFC } from "./unicode";

export function foldVietnamese(input: string): string {
  return normalizeNFC(input)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}
