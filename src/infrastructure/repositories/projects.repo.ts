import { cache } from "react";
import { and, asc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { db } from "@/infrastructure/db/client";
import { boardColumns, projectMembers, projects, stories, users } from "@/infrastructure/db/schema";
import type { MembershipOutcome, ProjectsRepo } from "@/application/ports";
import type { ProjectRole } from "@/domain/services/project-roles";
import type { ProjectDto, ProjectMemberDto } from "@/domain/types";
import { lockProject, type Tx } from "./board/move.queries";

const DEFAULT_COLUMNS = ["Za rad", "U toku", "Provera", "Gotovo"];

const dtoColumns = {
  id: projects.id,
  name: projects.name,
  key: projects.key,
  publicToken: projects.publicToken,
  repoUrl: projects.repoUrl,
  deletedAt: projects.deletedAt,
};

const memberCount =
  sql<number>`(select count(*) from ${projectMembers} pm where pm.project_id = ${projects}.id)`.mapWith(Number);

const storyCount =
  sql<number>`(select count(*) from ${stories} s where s.project_id = ${projects}.id)`.mapWith(Number);
const doneCount =
  sql<number>`(select count(*) from ${stories} s where s.project_id = ${projects}.id and s.completed_at is not null)`.mapWith(Number);

const findForMemberCached = cache(
  async (id: string, userId: string, includeTrashed: boolean): Promise<ProjectDto | null> => {
    const rows = await db
      .select({ ...dtoColumns, role: projectMembers.role })
      .from(projects)
      .innerJoin(
        projectMembers,
        and(eq(projectMembers.projectId, projects.id), eq(projectMembers.userId, userId)),
      )
      .where(and(eq(projects.id, id), includeTrashed ? undefined : isNull(projects.deletedAt)))
      .limit(1);
    return rows[0] ?? null;
  },
);

/**
 * Runs a membership change under the project lock and refuses one that would
 * leave the project without an administrator.
 */
async function changeMembership(
  projectId: string,
  userId: string,
  keepsAdmin: boolean,
  change: (tx: Tx) => Promise<unknown>,
): Promise<MembershipOutcome> {
  return db.transaction(async (tx) => {
    await lockProject(tx, projectId);
    const rows = await tx
      .select({ userId: projectMembers.userId, role: projectMembers.role })
      .from(projectMembers)
      .where(eq(projectMembers.projectId, projectId));
    const target = rows.find((row) => row.userId === userId);
    if (!target) return "missing";
    const admins = rows.filter((row) => row.role === "admin").length;
    if (target.role === "admin" && !keepsAdmin && admins === 1) return "last-admin";
    await change(tx);
    return "ok";
  });
}

const membership = (projectId: string, userId: string) =>
  and(eq(projectMembers.projectId, projectId), eq(projectMembers.userId, userId));

const memberColumns = {
  userId: users.id,
  firstName: users.firstName,
  lastName: users.lastName,
  email: users.email,
  role: projectMembers.role,
  weeklyCapacityHours: projectMembers.weeklyCapacityHours,
};

export const projectsRepo: ProjectsRepo = {
  async listForUser(userId) {
    return db
      .select({ ...dtoColumns, role: projectMembers.role, memberCount, storyCount, doneCount })
      .from(projectMembers)
      .innerJoin(projects, eq(projects.id, projectMembers.projectId))
      .where(and(eq(projectMembers.userId, userId), isNull(projects.deletedAt)))
      .orderBy(asc(projects.name));
  },

  async listTrashForUser(userId) {
    return db
      .select({ ...dtoColumns, role: projectMembers.role })
      .from(projectMembers)
      .innerJoin(projects, eq(projects.id, projectMembers.projectId))
      .where(
        and(
          eq(projectMembers.userId, userId),
          eq(projectMembers.role, "admin"),
          isNotNull(projects.deletedAt),
        ),
      )
      .orderBy(asc(projects.name));
  },

  findForMember: (id, userId, includeTrashed = false) => findForMemberCached(id, userId, includeTrashed),

  async createdAt(id) {
    const [row] = await db.select({ createdAt: projects.createdAt }).from(projects).where(eq(projects.id, id));
    return row?.createdAt ?? null;
  },

  async findByPublicToken(token) {
    const rows = await db
      .select(dtoColumns)
      .from(projects)
      .where(and(eq(projects.publicToken, token), isNull(projects.deletedAt)))
      .limit(1);
    return rows[0] ?? null;
  },

  async setPublicToken(projectId, token) {
    await db.update(projects).set({ publicToken: token }).where(eq(projects.id, projectId));
  },

  async setRepoUrl(projectId, url) {
    await db.update(projects).set({ repoUrl: url }).where(eq(projects.id, projectId));
  },

  async create(userId, name, key) {
    const id = crypto.randomUUID();
    await db.transaction(async (tx) => {
      await tx.insert(projects).values({ id, name, key, createdById: userId });
      await tx.insert(boardColumns).values(
        DEFAULT_COLUMNS.map((column, position) => ({
          projectId: id,
          name: column,
          position,
          isDone: position === DEFAULT_COLUMNS.length - 1,
        })),
      );
      await tx.insert(projectMembers).values({ projectId: id, userId, role: "admin" });
    });
    return { id, name, key, publicToken: null, repoUrl: null, deletedAt: null, role: "admin" };
  },

  async softDelete(id) {
    await db
      .update(projects)
      .set({ deletedAt: new Date() })
      .where(and(eq(projects.id, id), isNull(projects.deletedAt)));
  },

  async restore(id) {
    const rows = await db
      .update(projects)
      .set({ deletedAt: null })
      .where(and(eq(projects.id, id), isNotNull(projects.deletedAt)))
      .returning({ id: projects.id });
    return rows.length > 0;
  },

  async permanentDelete(id) {
    return db.transaction(async (tx) => {
      const [target] = await tx
        .select({ id: projects.id })
        .from(projects)
        .where(and(eq(projects.id, id), isNotNull(projects.deletedAt)))
        .for("update");
      if (!target) return false;
      await tx.delete(stories).where(eq(stories.projectId, id));
      // Everything else cascades from the project.
      await tx.delete(projects).where(eq(projects.id, id));
      return true;
    });
  },

  async members(projectId): Promise<ProjectMemberDto[]> {
    return db
      .select(memberColumns)
      .from(projectMembers)
      .innerJoin(users, eq(users.id, projectMembers.userId))
      .where(eq(projectMembers.projectId, projectId))
      .orderBy(asc(users.lastName), asc(users.firstName));
  },

  async membersForExport(projectId) {
    const rows = await db
      .select({ ...memberColumns, joinedAt: projectMembers.joinedAt })
      .from(projectMembers)
      .innerJoin(users, eq(users.id, projectMembers.userId))
      .where(eq(projectMembers.projectId, projectId))
      .orderBy(asc(projectMembers.joinedAt), asc(projectMembers.userId));
    return rows.map((row) => ({ ...row, joinedAt: row.joinedAt.toISOString() }));
  },

  async isMember(projectId, userId) {
    const rows = await db
      .select({ userId: projectMembers.userId })
      .from(projectMembers)
      .where(membership(projectId, userId))
      .limit(1);
    return rows.length > 0;
  },

  async addMember(projectId, userId, role: ProjectRole) {
    const rows = await db
      .insert(projectMembers)
      .values({ projectId, userId, role })
      .onConflictDoNothing()
      .returning({ userId: projectMembers.userId });
    return rows.length > 0;
  },

  setMemberRole: (projectId, userId, role) =>
    changeMembership(projectId, userId, role === "admin", (tx) =>
      tx.update(projectMembers).set({ role }).where(membership(projectId, userId)),
    ),

  async setMemberCapacity(projectId, userId, weeklyCapacityHours) {
    await db.update(projectMembers).set({ weeklyCapacityHours }).where(membership(projectId, userId));
  },

  removeMember: (projectId, userId) =>
    changeMembership(projectId, userId, false, (tx) =>
      tx.delete(projectMembers).where(membership(projectId, userId)),
    ),
};
