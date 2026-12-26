/** Due today or in the six days after it. Dates are ISO days. */
export function dueWithinWeek(dueDate: string | null, today: string): boolean {
  if (!dueDate || dueDate < today) return false;
  const end = new Date(`${today}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 6);
  return dueDate <= end.toISOString().slice(0, 10);
}
