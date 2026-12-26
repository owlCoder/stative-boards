import type { BoardColumnDto, StoryDto } from "@/domain/types";

/**
 * „Završeno" kolona. Prednost ima eksplicitno označena (`isDone`); ako nijedna
 * nije označena, fallback je kolona sa najvećom pozicijom (poslednja) — čuva
 * ponašanje za timove kreirane pre eksplicitnog flag-a.
 */
export function doneColumnId(
  columns: Pick<BoardColumnDto, "id" | "position" | "isDone">[],
): string | null {
  if (columns.length === 0) return null;
  const explicit = columns.find((col) => col.isDone);
  if (explicit) return explicit.id;
  return columns.reduce((max, col) => (col.position > max.position ? col : max)).id;
}

export interface StoryProgress {
  doneCount: number;
  totalCount: number;
  doneHours: number;
  totalHours: number;
}

export function storyProgress(
  stories: Pick<StoryDto, "columnId" | "estimatedHours">[],
  doneId: string | null,
): StoryProgress {
  let doneCount = 0;
  let doneHours = 0;
  let totalHours = 0;
  for (const story of stories) {
    totalHours += story.estimatedHours ?? 0;
    if (doneId !== null && story.columnId === doneId) {
      doneCount++;
      doneHours += story.estimatedHours ?? 0;
    }
  }
  return { doneCount, totalCount: stories.length, doneHours, totalHours };
}
