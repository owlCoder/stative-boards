export const LOCALES = ["sr", "sr-Cyrl", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "sr";
export const LOCALE_COOKIE = "NEXT_LOCALE";

/** Every language names itself, whatever the interface is set to. */
export const LOCALE_NAMES: Record<Locale, string> = {
  sr: "Srpski",
  "sr-Cyrl": "Српски",
  en: "English",
};

export const LOCALE_SCRIPTS: Partial<Record<Locale, string>> = {
  sr: "latinica",
  "sr-Cyrl": "ћирилица",
};

/** Short codes shown as the language's badge. */
export const LOCALE_SHORT: Record<Locale, string> = {
  sr: "SR",
  "sr-Cyrl": "СР",
  en: "EN",
};

/** BCP-47 oznake za Intl API (formatiranje datuma) i <html lang>. */
export const INTL_LOCALES: Record<Locale, string> = {
  sr: "sr-Latn-RS",
  "sr-Cyrl": "sr-Cyrl-RS",
  en: "en-GB",
};

export const HTML_LANGS: Record<Locale, string> = {
  sr: "sr-Latn",
  "sr-Cyrl": "sr-Cyrl",
  en: "en",
};

export function isLocale(value: string | undefined): value is Locale {
  return !!value && (LOCALES as readonly string[]).includes(value);
}

/** Mini interpolacija: fmt("Zdravo {name}", { name: "Ana" }) → "Zdravo Ana". */
export function fmt(template: string, params: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    params[key] !== undefined ? String(params[key]) : `{${key}}`,
  );
}
