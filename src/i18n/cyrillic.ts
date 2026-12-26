const PAIRS: Record<string, string> = {
  Lj: "Љ", LJ: "Љ", lj: "љ", Nj: "Њ", NJ: "Њ", nj: "њ", Dž: "Џ", DŽ: "Џ", dž: "џ",
  A: "А", B: "Б", V: "В", G: "Г", D: "Д", Đ: "Ђ", E: "Е", Ž: "Ж", Z: "З", I: "И", J: "Ј", K: "К", L: "Л",
  M: "М", N: "Н", O: "О", P: "П", R: "Р", S: "С", T: "Т", Ć: "Ћ", U: "У", F: "Ф", H: "Х", C: "Ц", Č: "Ч", Š: "Ш",
  a: "а", b: "б", v: "в", g: "г", d: "д", đ: "ђ", e: "е", ž: "ж", z: "з", i: "и", j: "ј", k: "к", l: "л",
  m: "м", n: "н", o: "о", p: "п", r: "р", s: "с", t: "т", ć: "ћ", u: "у", f: "ф", h: "х", c: "ц", č: "ч", š: "ш",
};

/** Names that stay in Latin script. Words with q, w, x or y and ALL-CAPS acronyms stay too. */
const KEEP = new Set(["Stative", "Boards", "Tapiz", "Solutions", "Software", "Danijel", "Backlog", "backlog", "backloga", "backlogu", "sprint", "GitHub", "Docker", "scrypt"]);

function word(value: string): string {
  if (KEEP.has(value) || /[qwxy]/i.test(value) || /^[A-Z]{2,}$/.test(value)) return value;
  return value.replace(/Lj|LJ|lj|Nj|NJ|nj|Dž|DŽ|dž|\p{L}/gu, (letter) => PAIRS[letter] ?? letter);
}

/** Serbian Latin → Cyrillic, leaving {placeholders}, URLs and product names alone. */
export function toCyrillic(text: string): string {
  return text.replace(/(\{[^}]*\}|https?:\/\/\S+|\S+\.nl\b)|(\p{L}+)/gu, (match, verbatim) =>
    verbatim ? match : word(match),
  );
}

export function mapStrings<T>(value: T, map: (text: string) => string): T {
  if (typeof value === "string") return map(value) as T;
  if (Array.isArray(value)) return value.map((child) => mapStrings(child, map)) as T;
  return Object.fromEntries(Object.entries(value as object).map(([key, child]) => [key, mapStrings(child, map)])) as T;
}
