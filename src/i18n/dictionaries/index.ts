import type { Locale } from "../config";
import { mapStrings, toCyrillic } from "../cyrillic";
import { sr, type Dict } from "./sr";
import { en } from "./en";

export type { Dict };

export const DICTIONARIES: Record<Locale, Dict> = {
  sr,
  "sr-Cyrl": mapStrings(sr, toCyrillic),
  en,
};
