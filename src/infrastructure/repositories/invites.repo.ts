import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/infrastructure/db/client";
import { projectInvites, projects } from "@/infrastructure/db/schema";
import type { ProjectRole } from "@/domain/services/project-roles";

export interface UsableInvite {
  projectId: string;
  projectName: string;
  role: ProjectRole;
}

export const invitesRepo = {
  async create(input: {
    projectId: string;
    tokenHash: string;
    role: ProjectRole;
    createdById: string;
    expiresAt: Date;
  }): Promise<void> {
    await db.insert(projectInvites).values(input);
  },

  /** Not revoked, not expired, and its project is not in Trash. */
  async findUsable(tokenHash: string): Promise<UsableInvite | null> {
    const rows = await db
      .select({ projectId: projects.id, projectName: projects.name, role: projectInvites.role })
      .from(projectInvites)
      .innerJoin(projects, eq(projects.id, projectInvites.projectId))
      .where(
        and(
          eq(projectInvites.tokenHash, tokenHash),
          isNull(projectInvites.revokedAt),
          gt(projectInvites.expiresAt, new Date()),
          isNull(projects.deletedAt),
        ),
      )
      .limit(1);
    return rows[0] ?? null;
  },

  async revokeAll(projectId: string): Promise<void> {
    await db
      .update(projectInvites)
      .set({ revokedAt: new Date() })
      .where(and(eq(projectInvites.projectId, projectId), isNull(projectInvites.revokedAt)));
  },
};
