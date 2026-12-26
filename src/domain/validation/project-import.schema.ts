import { z } from "zod";
import { projectKeyFromName } from "@/domain/services/project-key";
import { LABEL_COLORS } from "@/domain/types/label.types";
import { projectRoleSchema, repoUrlSchema } from "./project.schema";

const uuid = z.string().uuid();
const isoTimestamp = z.string().refine((value) => {
  const date = new Date(value);
  return (
    !Number.isNaN(date.getTime()) &&
    date.getTime() >= Date.UTC(1970, 0, 1) &&
    date.getTime() <= Date.UTC(9999, 0, 1) &&
    date.toISOString() === value
  );
}, "Datum i vreme moraju biti u ISO 8601 UTC formatu");
const isoDay = z.string().refine((value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, "Datum mora biti u formatu YYYY-MM-DD");
const email = z.string().email().max(255);
const nonNegativeInt = z.number().int().min(0).max(2_147_483_647);
const longText = z.string().refine(
  (value) => new TextEncoder().encode(value).byteLength <= 65_535,
  "Tekst prelazi maksimalnu veličinu za bazu podataka",
);

const currentSchema = z.object({
  formatVersion: z.literal(2),
  exportedAt: isoTimestamp,
  project: z.object({
    id: uuid,
    name: z.string().trim().min(3).max(100),
    key: z.string().regex(/^[A-Z0-9]{1,10}$/),
    githubRepo: z.union([repoUrlSchema, z.null()]),
    createdAt: isoTimestamp,
  }).strict(),
  members: z.array(z.object({
    userId: uuid,
    firstName: z.string().trim().min(1).max(100),
    lastName: z.string().trim().min(1).max(100),
    email,
    joinedAt: isoTimestamp,
    role: projectRoleSchema,
    weeklyCapacityHours: z.number().int().min(0).max(168).nullable().optional(),
  }).strict()),
  columns: z.array(z.object({
    id: uuid,
    projectId: uuid,
    name: z.string().trim().min(1).max(100),
    position: nonNegativeInt,
    wipLimit: nonNegativeInt.nullable(),
    isDone: z.boolean(),
  }).strict()),
  sprints: z.array(z.object({
    id: uuid,
    projectId: uuid,
    name: z.string().trim().min(1).max(100),
    goal: longText.nullable(),
    startDate: isoDay,
    endDate: isoDay,
    status: z.enum(["planned", "active", "completed"]),
    createdAt: isoTimestamp,
    storyCount: nonNegativeInt,
    totalHours: nonNegativeInt,
  }).strict()),
  stories: z.array(z.object({
    id: uuid,
    projectId: uuid,
    columnId: uuid.nullable(),
    columnName: z.string().max(100).nullable(),
    number: z.number().int().min(1).max(1_000_000),
    sprintId: uuid.nullable(),
    sprintName: z.string().max(100).nullable(),
    title: z.string().min(1).max(255),
    description: longText.nullable(),
    position: nonNegativeInt,
    authorId: uuid.nullable(),
    authorName: z.string().trim().min(1).max(201),
    authorEmail: email,
    assigneeId: uuid.nullable(),
    assigneeName: z.string().max(201).nullable(),
    assigneeEmail: email.nullable(),
    estimatedHours: z.number().int().min(0).max(999).nullable().optional(),
    priority: z.enum(["low", "medium", "high"]),
    type: z.enum(["story", "bug"]).default("story"),
    severity: z.enum(["low", "medium", "high"]).nullable().default(null),
    bugStatus: z.enum(["open", "confirmed", "not_a_bug", "resolved"]).nullable().default(null),
    dueDate: isoDay.nullable(),
    completedAt: isoTimestamp.nullable(),
    createdAt: isoTimestamp,
    updatedAt: isoTimestamp,
  }).strict()),
  tasks: z.array(z.object({
    id: uuid,
    storyId: uuid,
    title: z.string().min(1).max(255),
    done: z.boolean(),
    position: nonNegativeInt,
    createdAt: isoTimestamp,
  }).strict()),
  comments: z.array(z.object({
    id: uuid,
    storyId: uuid,
    authorId: uuid.nullable(),
    authorName: z.string().trim().min(1).max(201),
    authorEmail: email,
    body: longText,
    createdAt: isoTimestamp,
  }).strict()),
  retrospectives: z.array(z.object({
    id: uuid,
    sprintId: uuid,
    authorId: uuid.nullable(),
    authorName: z.string().trim().min(1).max(201),
    authorEmail: email,
    category: z.enum(["good", "bad"]),
    body: z.string().min(1).max(1000),
    createdAt: isoTimestamp,
  }).strict()),
  activities: z.array(z.object({
    id: uuid,
    projectId: uuid,
    actorId: uuid.nullable(),
    actorName: z.string().trim().min(1).max(201),
    actorEmail: email,
    type: z.enum([
      "story_created",
      "story_moved",
      "story_updated",
      "story_deleted",
      "comment_added",
      "task_done",
      "sprint_started",
      "sprint_completed",
      "member_added",
      "member_removed",
      "repo_linked",
    ]),
    storyId: uuid.nullable(),
    detail: z.string().max(500),
    createdAt: isoTimestamp,
  }).strict()),
  // Absent from exports made before labels existed.
  labels: z.array(z.object({
    id: uuid,
    name: z.string().trim().min(1).max(40),
    color: z.enum(LABEL_COLORS),
  }).strict()).default([]),
  storyLabels: z.array(z.object({ storyId: uuid, labelId: uuid }).strict()).default([]),
}).strict();

/**
 * Format 1 is the export of the earlier Tapiz Boards releases. It had a project
 * owner and story points instead of roles and story numbers.
 */
type LegacyRecord = Record<string, unknown>;

const without = (record: LegacyRecord, ...keys: string[]): LegacyRecord =>
  Object.fromEntries(Object.entries(record).filter(([key]) => !keys.includes(key)));

function upgradeVersion1(value: unknown): unknown {
  const source = value as LegacyRecord | null;
  if (!source || source.formatVersion !== 1) return value;
  const project = without((source.project ?? {}) as LegacyRecord, "ownerId", "ownerName", "ownerEmail");
  const list = (items: unknown): LegacyRecord[] => (Array.isArray(items) ? items : []);
  const order = [...list(source.stories)].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const numbers = new Map(order.map((story, index) => [story.id, index + 1]));
  return {
    ...source,
    formatVersion: 2,
    project: { ...project, key: projectKeyFromName(String(project.name ?? "")) },
    members: list(source.members).map((member) => ({
      ...without(member, "isOwner"),
      role: member.isOwner ? "admin" : "member",
    })),
    sprints: list(source.sprints).map((sprint) => ({ ...without(sprint, "totalPoints"), totalHours: 0 })),
    stories: list(source.stories).map((story) => ({
      ...without(story, "storyPoints"),
      number: numbers.get(story.id),
      completedAt: null,
    })),
  };
}

export const projectImportSchema = z.preprocess(upgradeVersion1, currentSchema);

export type ProjectImportData = z.infer<typeof currentSchema>;

function uniqueIds(values: string[]): boolean {
  return new Set(values).size === values.length;
}

export function projectImportRelationshipError(data: ProjectImportData): string | null {
  const projectId = data.project.id;
  const columnIds = new Set(data.columns.map((column) => column.id));
  const sprintIds = new Set(data.sprints.map((sprint) => sprint.id));
  const storyIds = new Set(data.stories.map((story) => story.id));

  if (data.columns.length === 0 || data.columns.filter((column) => column.isDone).length > 1) {
    return "Projekat mora imati kolone i najviše jednu završnu (Done) kolonu.";
  }
  if (data.sprints.filter((sprint) => sprint.status === "active").length > 1) {
    return "Projekat ne može imati više od jednog aktivnog sprinta.";
  }

  const idGroups = [
    data.members.map((item) => item.userId),
    data.columns.map((item) => item.id),
    data.sprints.map((item) => item.id),
    data.stories.map((item) => item.id),
    data.tasks.map((item) => item.id),
    data.comments.map((item) => item.id),
    data.retrospectives.map((item) => item.id),
    data.activities.map((item) => item.id),
    data.labels.map((item) => item.id),
  ];
  if (idGroups.some((ids) => !uniqueIds(ids))) {
    return "Datoteka sadrži duplirane ID-jeve unutar iste vrste zapisa.";
  }

  if (
    data.columns.some((item) => item.projectId !== projectId) ||
    data.sprints.some((item) => item.projectId !== projectId) ||
    data.stories.some((item) => item.projectId !== projectId) ||
    data.activities.some((item) => item.projectId !== projectId)
  ) {
    return "Neki zapisi ne pripadaju projektu navedenom u datoteci.";
  }
  const labelIds = new Set(data.labels.map((label) => label.id));
  if (
    !uniqueIds(data.labels.map((label) => label.name)) ||
    !uniqueIds(data.storyLabels.map((link) => `${link.storyId} ${link.labelId}`)) ||
    data.storyLabels.some((link) => !storyIds.has(link.storyId) || !labelIds.has(link.labelId))
  ) {
    return "Datoteka sadrži neispravne ili duplirane oznake.";
  }
  if (data.sprints.some((sprint) => sprint.startDate > sprint.endDate)) {
    return "Datum početka sprinta ne može biti posle datuma završetka.";
  }
  if (data.stories.some((story) => story.createdAt > story.updatedAt)) {
    return "Datum izmene zadatka ne može biti pre datuma kreiranja.";
  }
  if (!uniqueIds(data.stories.map((story) => String(story.number)))) {
    return "Datoteka sadrži duplirane brojeve zadataka.";
  }
  if (data.stories.some((item) =>
    (item.columnId !== null && !columnIds.has(item.columnId)) ||
    (item.sprintId !== null && !sprintIds.has(item.sprintId)) ||
    (item.assigneeId !== null && (item.assigneeName === null || item.assigneeEmail === null))
  )) {
    return "Zadatak sadrži neispravnu vezu ka koloni, sprintu ili zaduženoj osobi.";
  }
  if (
    data.tasks.some((item) => !storyIds.has(item.storyId)) ||
    data.comments.some((item) => !storyIds.has(item.storyId)) ||
    data.retrospectives.some((item) => !sprintIds.has(item.sprintId)) ||
    data.activities.some((item) => item.storyId !== null && !storyIds.has(item.storyId))
  ) {
    return "Datoteka sadrži checklist, komentar, retrospektivu ili aktivnost s nepostojećom vezom.";
  }

  return null;
}

export function projectImportValidationMessage(value: unknown): string | null {
  const parsed = projectImportSchema.safeParse(value);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const path = issue.path.length > 0 ? `${issue.path.join(".")}: ` : "";
    return `${path}${issue.message}`;
  }
  return projectImportRelationshipError(parsed.data);
}
