const LATIN: Record<string, string> = { đ: "dj", Đ: "DJ" };

/** Story key prefix from a project name: "Studentski servis" → "SS", "Biblioteka" → "BIB". */
export function projectKeyFromName(name: string): string {
  const words = name
    .replace(/[đĐ]/g, (letter) => LATIN[letter])
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter(Boolean);
  if (words.length === 0) return "PRJ";
  if (words.length === 1) return words[0].slice(0, 3);
  return words.map((word) => word[0]).join("").slice(0, 4);
}

export const storyKey = (projectKey: string, number: number) => `${projectKey}-${number}`;
