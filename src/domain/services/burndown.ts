/** Hours of a sprint still open at the end of each day. Days are yyyy-mm-dd. */
export interface Burndown {
  days: string[];
  total: number;
  /** One value per elapsed day, starting with the first; shorter than `days` while running. */
  remaining: number[];
}

function addDay(day: string): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

export function sprintBurndown(
  stories: { estimatedHours: number | null; completedAt: string | null }[],
  sprint: { startDate: string; endDate: string },
  today: string,
): Burndown {
  const days: string[] = [];
  for (let day = sprint.startDate; day <= sprint.endDate && days.length < 366; day = addDay(day)) {
    days.push(day);
  }
  const total = stories.reduce((sum, story) => sum + (story.estimatedHours ?? 0), 0);
  const remaining = days
    .filter((day) => day <= today)
    .map((day) =>
      stories.reduce(
        (open, story) =>
          story.completedAt && story.completedAt.slice(0, 10) <= day
            ? open - (story.estimatedHours ?? 0)
            : open,
        total,
      ),
    );
  return { days, total, remaining };
}
