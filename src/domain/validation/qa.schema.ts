import { z } from "zod";

export const qaSessionSchema = z.object({
  name: z.string().trim().min(1, "Naziv sesije je obavezan").max(100, "Naziv je predugačak"),
  deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Neispravan datum roka"),
});
export type QaSessionInput = z.infer<typeof qaSessionSchema>;

export const bugReportSchema = z.object({
  title: z.string().trim().min(1, "Naslov je obavezan").max(255, "Naslov je predugačak"),
  description: z.string().trim().min(1, "Opišite kako se greška ponavlja").max(5000, "Opis je predugačak"),
  severity: z.enum(["low", "medium", "high"]),
});
export type BugReportInput = z.infer<typeof bugReportSchema>;

export const bugStatusSchema = z.enum(["open", "confirmed", "not_a_bug", "resolved"]);
export const qaStatusSchema = z.enum(["active", "closed"]);
