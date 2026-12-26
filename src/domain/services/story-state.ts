import type { BoardColumnDto, StoryDto } from "@/domain/types";
import { doneColumnId } from "./board-insights";

/**
 * How full the state glyph of a story is: 0 = not started (backlog or first
 * column), 1 = done, in between = by checklist, otherwise by column.
 */
export function storyFraction(
  story: Pick<StoryDto, "columnId" | "taskCount" | "tasksDone">,
  columns: Pick<BoardColumnDto, "id" | "position" | "isDone">[],
): number {
  if (story.columnId === null) return 0;
  if (story.columnId === doneColumnId(columns)) return 1;
  const index = columns.findIndex((column) => column.id === story.columnId);
  if (index <= 0) return 0;
  const share = story.taskCount > 0 ? story.tasksDone / story.taskCount : index / (columns.length - 1);
  return Math.min(0.8, Math.max(0.2, share));
}

/** The glyph for a column header: hollow, filling by position, full for Done. */
export function columnFraction(
  columnId: string,
  columns: Pick<BoardColumnDto, "id" | "position" | "isDone">[],
): number {
  return storyFraction({ columnId, taskCount: 0, tasksDone: 0 }, columns);
}
