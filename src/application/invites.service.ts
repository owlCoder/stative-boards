import { createHash, randomBytes } from "node:crypto";
import type { ProjectRole } from "@/domain/services/project-roles";
import { invitesRepo } from "@/infrastructure/repositories/invites.repo";
import { projectsRepo } from "@/infrastructure/repositories/projects.repo";
import { fail, ok, type ActionResult } from "@/lib/action-result";

export const INVITE_DAYS = 7;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export const invitesService = {
  /** Returns the token once; the database keeps only its hash. */
  async create(projectId: string, createdById: string, role: ProjectRole): Promise<string> {
    const token = randomBytes(24).toString("base64url");
    await invitesRepo.create({
      projectId,
      tokenHash: hash(token),
      role,
      createdById,
      expiresAt: new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000),
    });
    return token;
  },

  findUsable: (token: string) =>
    /^[A-Za-z0-9_-]{32}$/.test(token) ? invitesRepo.findUsable(hash(token)) : Promise.resolve(null),

  /** Joins the project; someone who is already a member keeps their role. */
  async accept(token: string, userId: string): Promise<ActionResult<{ projectId: string; joined: boolean }>> {
    const invite = await this.findUsable(token);
    if (!invite) return fail("Pozivni link nije važeći ili je istekao");
    const joined = await projectsRepo.addMember(invite.projectId, userId, invite.role);
    return ok({ projectId: invite.projectId, joined });
  },

  revokeAll: (projectId: string) => invitesRepo.revokeAll(projectId),
};
