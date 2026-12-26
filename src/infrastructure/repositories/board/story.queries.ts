import { and, asc, desc, eq, ilike, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/infrastructure/db/client";
import {
  attachments,
  boardColumns,
  comments,
  labels,
  storyLabels,
  sprints,
  stories,
  storyTasks,
  projects,
  projectMembers,
  users,
} from "@/infrastructure/db/schema";
import type {
  BoardColumnWithStories,
  MyWorkItem,
  SearchHit,
  ProjectExportComment,
  ProjectExportStory,
  ProjectExportTask,
  LabelDto,
  StoryDto,
} from "@/domain/types";
import { getColumns } from "./column.queries";
import { syncCompletedAt, storyOrder } from "./move.queries";

const assignees = alias(users, "assignees");
const ownProjects = alias(projects, "own_projects");
const exportAuthors = alias(users, "export_authors");
const exportAssignees = alias(users, "export_assignees");

export const storyColumns = {
  id: stories.id,
  projectId: stories.projectId,
  columnId: stories.columnId,
  sprintId: stories.sprintId,
  sprintName: sprints.name,
  key: sql<string>`(select p.key from ${projects} p where p.id = ${stories.projectId}) || '-' || ${stories.number}`,
  title: stories.title,
  description: stories.description,
  position: stories.position,
  authorId: stories.authorId,
  authorName: sql<string>`coalesce(${users.firstName} || ' ' || ${users.lastName}, nullif(${stories.authorName}, ''), '')`,
  authorEmail: sql<string>`coalesce(${users.email}, nullif(${stories.authorEmail}, ''), '')`,
  assigneeId: stories.assigneeId,
  assigneeName: sql<
    string | null
  >`${assignees.firstName} || ' ' || ${assignees.lastName}`,
  estimatedHours: stories.estimatedHours,
  priority: stories.priority,
  type: stories.type,
  severity: stories.severity,
  bugStatus: stories.bugStatus,
  dueDate: stories.dueDate,
  // Written out by hand: a bare "id" would be ambiguous inside the subqueries.
  attachmentCount: sql<number>`(select count(*) from ${attachments} a where a.story_id = ${stories}.id)`.mapWith(Number),
  labels: sql<LabelDto[]>`coalesce((select json_agg(json_build_object('id', l.id, 'name', l.name, 'color', l.color) order by lower(l.name)) from ${storyLabels} sl join ${labels} l on l.id = sl.label_id where sl.story_id = ${stories}.id), '[]'::json)`,
  completedAt: sql<string | null>`to_char(${stories.completedAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`,
  commentCount: sql<number>`(select count(*) from ${comments} where ${comments.storyId} = ${stories.id})`.mapWith(Number),
  taskCount: sql<number>`(select count(*) from ${storyTasks} where ${storyTasks.storyId} = ${stories.id})`.mapWith(Number),
  tasksDone: sql<number>`(select count(*) from ${storyTasks} where ${storyTasks.storyId} = ${stories.id} and ${storyTasks.done} = true)`.mapWith(Number),
  createdAt: sql<string>`to_char(${stories.createdAt}, 'DD.MM.YYYY.')`,
};

export function storySelect() {
  return db
    .select(storyColumns)
    .from(stories)
    .leftJoin(users, eq(users.id, stories.authorId))
    .leftJoin(assignees, eq(assignees.id, stories.assigneeId))
    .leftJoin(sprints, eq(sprints.id, stories.sprintId));
}

/** Board columns with the stories of one sprint (the active one), grouped in a single pass. */
export async function getBoardWithStories(
  projectId: string,
  sprintId: string,
): Promise<BoardColumnWithStories[]> {
  const [cols, sprintStories] = await Promise.all([
    getColumns(projectId),
    storySelect()
      .where(and(eq(stories.projectId, projectId), eq(stories.sprintId, sprintId)))
      .orderBy(...storyOrder),
  ]);
  const byColumn = new Map<string, StoryDto[]>(cols.map((col) => [col.id, []]));
  for (const story of sprintStories) {
    if (story.columnId !== null) byColumn.get(story.columnId)?.push(story);
  }
  return cols.map((col) => ({ ...col, stories: byColumn.get(col.id) ?? [] }));
}

/** Backlog = every story outside the active sprint (all stories when none is active). */
export async function getBacklogStories(
  projectId: string,
  activeSprintId: string | null,
): Promise<StoryDto[]> {
  return storySelect()
    .where(
      activeSprintId === null
        ? eq(stories.projectId, projectId)
        : and(
            eq(stories.projectId, projectId),
            or(isNull(stories.sprintId), ne(stories.sprintId, activeSprintId)),
          ),
    )
    .orderBy(...storyOrder);
}

export async function getStoryById(id: string): Promise<StoryDto | null> {
  const rows = await storySelect().where(eq(stories.id, id)).limit(1);
  return rows[0] ?? null;
}

/** Batch variant: one query for all sprints (avoids N queries per sprint on the sprints page). */
export async function getStoriesBySprints(
  sprintIds: string[],
): Promise<Record<string, StoryDto[]>> {
  const byId: Record<string, StoryDto[]> = {};
  if (sprintIds.length === 0) return byId;
  const rows = await storySelect()
    .where(inArray(stories.sprintId, sprintIds))
    .orderBy(...storyOrder);
  for (const row of rows) {
    if (row.sprintId === null) continue;
    (byId[row.sprintId] ??= []).push(row);
  }
  return byId;
}

export async function getStoriesForExport(projectId: string): Promise<ProjectExportStory[]> {
  const rows = await db
    .select({
      id: stories.id,
      projectId: stories.projectId,
      columnId: stories.columnId,
      columnName: boardColumns.name,
      number: stories.number,
      sprintId: stories.sprintId,
      sprintName: sprints.name,
      title: stories.title,
      description: stories.description,
      position: stories.position,
      authorId: stories.authorId,
      authorName: sql<string>`coalesce(${exportAuthors.firstName} || ' ' || ${exportAuthors.lastName}, nullif(${stories.authorName}, ''), '')`,
      authorEmail: sql<string>`coalesce(${exportAuthors.email}, nullif(${stories.authorEmail}, ''), '')`,
      assigneeId: stories.assigneeId,
      assigneeName: sql<string | null>`${exportAssignees.firstName} || ' ' || ${exportAssignees.lastName}`,
      assigneeEmail: exportAssignees.email,
      estimatedHours: stories.estimatedHours,
      priority: stories.priority,
      type: stories.type,
      severity: stories.severity,
      bugStatus: stories.bugStatus,
      dueDate: stories.dueDate,
      completedAt: stories.completedAt,
      createdAt: stories.createdAt,
      updatedAt: stories.updatedAt,
    })
    .from(stories)
    .leftJoin(exportAuthors, eq(exportAuthors.id, stories.authorId))
    .leftJoin(exportAssignees, eq(exportAssignees.id, stories.assigneeId))
    .leftJoin(boardColumns, eq(boardColumns.id, stories.columnId))
    .leftJoin(sprints, eq(sprints.id, stories.sprintId))
    .where(eq(stories.projectId, projectId))
    .orderBy(asc(stories.createdAt), asc(stories.id));

  return rows.map((row) => ({
    ...row,
    completedAt: row.completedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }));
}

export async function getTasksForStories(storyIds: string[]): Promise<ProjectExportTask[]> {
  if (storyIds.length === 0) return [];
  const rows = await db
    .select({
      id: storyTasks.id,
      storyId: storyTasks.storyId,
      title: storyTasks.title,
      done: storyTasks.done,
      position: storyTasks.position,
      createdAt: storyTasks.createdAt,
    })
    .from(storyTasks)
    .where(inArray(storyTasks.storyId, storyIds))
    .orderBy(asc(storyTasks.storyId), asc(storyTasks.position), asc(storyTasks.id));
  return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
}

export async function getCommentsForStoriesExport(storyIds: string[]): Promise<ProjectExportComment[]> {
  if (storyIds.length === 0) return [];
  const authors = alias(users, "export_comment_authors");
  const rows = await db
    .select({
      id: comments.id,
      storyId: comments.storyId,
      authorId: comments.authorId,
      authorName: sql<string>`coalesce(${authors.firstName} || ' ' || ${authors.lastName}, nullif(${comments.authorName}, ''), '')`,
      authorEmail: sql<string>`coalesce(${authors.email}, nullif(${comments.authorEmail}, ''), '')`,
      body: comments.body,
      createdAt: comments.createdAt,
    })
    .from(comments)
    .leftJoin(authors, eq(authors.id, comments.authorId))
    .where(inArray(comments.storyId, storyIds))
    .orderBy(asc(comments.createdAt), asc(comments.id));
  return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
}

/** Tasks in the user's projects whose title or key (SB-27) matches. */
export async function searchStoriesForUser(userId: string, query: string, limit: number): Promise<SearchHit[]> {
  const pattern = `%${query.replace(/[\\%_]/g, "\\$&")}%`;
  const key = /^([\p{L}\p{N}]+)-(\d{1,9})$/u.exec(query);
  return db
    .select({
      id: stories.id,
      projectId: stories.projectId,
      columnId: stories.columnId,
      sprintId: stories.sprintId,
      title: stories.title,
      key: sql<string>`${ownProjects.key} || '-' || ${stories.number}`,
      projectName: ownProjects.name,
    })
    .from(stories)
    .innerJoin(ownProjects, eq(ownProjects.id, stories.projectId))
    .innerJoin(
      projectMembers,
      and(eq(projectMembers.projectId, stories.projectId), eq(projectMembers.userId, userId)),
    )
    .where(
      and(
        isNull(ownProjects.deletedAt),
        or(
          ilike(stories.title, pattern),
          key ? and(ilike(ownProjects.key, key[1]), eq(stories.number, Number(key[2]))) : undefined,
        ),
      ),
    )
    .orderBy(desc(stories.updatedAt))
    .limit(limit);
}

/** All stories assigned to the user, across all their projects — for "My Work". */
export async function getStoriesAssignedToUser(userId: string): Promise<MyWorkItem[]> {
  return db
    .select({
      ...storyColumns,
      projectName: ownProjects.name,
      columnName: sql<string | null>`${boardColumns.name}`,
    })
    .from(stories)
    .leftJoin(users, eq(users.id, stories.authorId))
    .leftJoin(assignees, eq(assignees.id, stories.assigneeId))
    .leftJoin(sprints, eq(sprints.id, stories.sprintId))
    .innerJoin(ownProjects, eq(ownProjects.id, stories.projectId))
    .innerJoin(
      projectMembers,
      and(eq(projectMembers.projectId, stories.projectId), eq(projectMembers.userId, userId)),
    )
    .leftJoin(boardColumns, eq(boardColumns.id, stories.columnId))
    // Trashed projects aren't reachable, so their stories don't belong in My Work.
    .where(and(eq(stories.assigneeId, userId), isNull(ownProjects.deletedAt)))
    .orderBy(desc(stories.createdAt));
}

export async function createStory(input: {
  projectId: string;
  columnId: string | null;
  sprintId: string | null;
  title: string;
  description: string;
  position: number;
  authorId: string;
  type?: "bug";
  severity?: StoryDto["priority"];
  bugStatus?: "open";
  qaSessionId?: string;
  priority?: StoryDto["priority"];
}): Promise<void> {
  const [author] = await db.select({
    authorName: sql<string>`${users.firstName} || ' ' || ${users.lastName}`,
    authorEmail: users.email,
  }).from(users).where(eq(users.id, input.authorId)).limit(1);
  if (!author) throw new Error("Autor zadatka nije pronađen");
  await db.transaction(async (tx) => {
    // The counter update locks the project row, so two stories can't share a number.
    const [project] = await tx
      .update(projects)
      .set({ nextStoryNumber: sql`${projects.nextStoryNumber} + 1` })
      .where(eq(projects.id, input.projectId))
      .returning({ next: projects.nextStoryNumber });
    if (!project) throw new Error("Projekat ne postoji");
    await tx.insert(stories).values({ ...input, ...author, number: project.next - 1 });
    await syncCompletedAt(tx, input.projectId);
  });
}

/** Every editable story field, written in one statement after the service validated it. */
export async function updateStory(
  id: string,
  input: {
    title: string;
    description: string;
    assigneeId: string | null;
    estimatedHours: number | null;
    sprintId: string | null;
    columnId: string | null;
    priority: StoryDto["priority"];
    dueDate: string | null;
    /** Set only when the story changes column (appended to the end of the new one). */
    position?: number;
  },
): Promise<void> {
  await db.transaction(async (tx) => {
    const [story] = await tx
      .update(stories)
      .set(input)
      .where(eq(stories.id, id))
      .returning({ projectId: stories.projectId });
    if (story) await syncCompletedAt(tx, story.projectId);
  });
}

/**
 * Only change the assignee. Reject an outdated capacity suggestion atomically.
 */
export async function assignStoryFromSuggestion(
  projectId: string,
  storyId: string,
  newAssigneeId: string,
  expected: {
    assigneeId: string | null;
    estimatedHours: number | null;
    sprintId: string;
    columnId: string;
  },
): Promise<boolean> {
  const rows = await db
    .update(stories)
    .set({ assigneeId: newAssigneeId })
    .where(and(
      eq(stories.id, storyId),
      eq(stories.projectId, projectId),
      eq(stories.sprintId, expected.sprintId),
      eq(stories.columnId, expected.columnId),
      expected.assigneeId === null ? isNull(stories.assigneeId) : eq(stories.assigneeId, expected.assigneeId),
      expected.estimatedHours === null ? isNull(stories.estimatedHours) : eq(stories.estimatedHours, expected.estimatedHours),
    ))
    .returning({ id: stories.id });
  return rows.length > 0;
}

export async function removeStory(id: string): Promise<void> {
  await db.delete(stories).where(eq(stories.id, id));
}
