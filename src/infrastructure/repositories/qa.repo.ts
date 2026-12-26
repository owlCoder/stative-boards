import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { BugStatus, QaAssignmentDto, QaReportDto, QaSessionDto, QaStatus, StoryPriority } from "@/domain/types";
import { db } from "@/infrastructure/db/client";
import { projects, qaSessions, stories, users } from "@/infrastructure/db/schema";

const testers = alias(projects, "tester_projects");
const reporters = alias(users, "reporters");

const noBugs = (): Record<BugStatus, number> => ({ open: 0, confirmed: 0, not_a_bug: 0, resolved: 0 });

export const qaRepo = {
  async create(input: { projectId: string; name: string; deadline: string; tokenHash: string }): Promise<void> {
    await db.insert(qaSessions).values(input);
  },

  async findByTokenHash(tokenHash: string) {
    const [row] = await db
      .select({
        id: qaSessions.id,
        projectId: qaSessions.projectId,
        projectName: projects.name,
        name: qaSessions.name,
        deadline: qaSessions.deadline,
        status: qaSessions.status,
      })
      .from(qaSessions)
      .innerJoin(projects, and(eq(projects.id, qaSessions.projectId), isNull(projects.deletedAt)))
      .where(eq(qaSessions.tokenHash, tokenHash));
    return row ?? null;
  },

  async findById(id: string) {
    const [row] = await db.select().from(qaSessions).where(eq(qaSessions.id, id));
    return row ?? null;
  },

  /** Only a still-pending session can be taken, so two projects cannot both accept it. */
  async accept(id: string, testerProjectId: string): Promise<boolean> {
    const rows = await db
      .update(qaSessions)
      .set({ testerProjectId, status: "active" })
      .where(and(eq(qaSessions.id, id), eq(qaSessions.status, "pending")))
      .returning({ id: qaSessions.id });
    return rows.length > 0;
  },

  async setStatus(id: string, status: QaStatus): Promise<void> {
    await db.update(qaSessions).set({ status }).where(eq(qaSessions.id, id));
  },

  async setTokenHash(id: string, tokenHash: string): Promise<void> {
    await db.update(qaSessions).set({ tokenHash }).where(eq(qaSessions.id, id));
  },

  async remove(id: string): Promise<void> {
    await db.delete(qaSessions).where(eq(qaSessions.id, id));
  },

  async listForTested(projectId: string): Promise<QaSessionDto[]> {
    const rows = await db
      .select({
        id: qaSessions.id,
        name: qaSessions.name,
        deadline: qaSessions.deadline,
        status: qaSessions.status,
        testerName: testers.name,
      })
      .from(qaSessions)
      .leftJoin(testers, eq(testers.id, qaSessions.testerProjectId))
      .where(eq(qaSessions.projectId, projectId))
      .orderBy(desc(qaSessions.createdAt));
    if (rows.length === 0) return [];
    const counts = await db
      .select({ sessionId: stories.qaSessionId, status: stories.bugStatus, count: sql<number>`count(*)`.mapWith(Number) })
      .from(stories)
      .where(inArray(stories.qaSessionId, rows.map((row) => row.id)))
      .groupBy(stories.qaSessionId, stories.bugStatus);
    return rows.map((row) => {
      const bugs = noBugs();
      for (const count of counts) if (count.sessionId === row.id && count.status) bugs[count.status] = count.count;
      return { ...row, bugs };
    });
  },

  async listForTester(testerProjectId: string): Promise<QaAssignmentDto[]> {
    const rows = await db
      .select({
        id: qaSessions.id,
        name: qaSessions.name,
        deadline: qaSessions.deadline,
        status: qaSessions.status,
        testedName: projects.name,
      })
      .from(qaSessions)
      .innerJoin(projects, and(eq(projects.id, qaSessions.projectId), isNull(projects.deletedAt)))
      .where(eq(qaSessions.testerProjectId, testerProjectId))
      .orderBy(desc(qaSessions.createdAt));
    if (rows.length === 0) return [];
    const reports = await db
      .select({
        sessionId: stories.qaSessionId,
        id: stories.id,
        key: sql<string>`${projects.key} || '-' || ${stories.number}`,
        title: stories.title,
        severity: sql<StoryPriority>`coalesce(${stories.severity}, 'medium')`,
        status: sql<BugStatus>`coalesce(${stories.bugStatus}, 'open')`,
        authorName: sql<string>`coalesce(${reporters.firstName} || ' ' || ${reporters.lastName}, ${stories.authorName})`,
        createdAt: sql<string>`to_char(${stories.createdAt}, 'DD.MM.YYYY.')`,
      })
      .from(stories)
      .innerJoin(projects, eq(projects.id, stories.projectId))
      .leftJoin(reporters, eq(reporters.id, stories.authorId))
      .where(inArray(stories.qaSessionId, rows.map((row) => row.id)))
      .orderBy(desc(stories.createdAt));
    return rows.map((row) => ({
      ...row,
      reports: reports
        .filter((report) => report.sessionId === row.id)
        .map(({ id, key, title, severity, status, authorName, createdAt }): QaReportDto => ({ id, key, title, severity, status, authorName, createdAt })),
    }));
  },

  async setBugStatus(projectId: string, storyId: string, status: BugStatus): Promise<{ qaSessionId: string | null } | null> {
    const [row] = await db
      .update(stories)
      .set({ bugStatus: status })
      .where(and(eq(stories.id, storyId), eq(stories.projectId, projectId), eq(stories.type, "bug")))
      .returning({ qaSessionId: stories.qaSessionId });
    return row ?? null;
  },
};
