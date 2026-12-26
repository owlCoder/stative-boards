import { projectKeyFromName } from "@/domain/services/project-key";
import type { ProjectRole } from "@/domain/services/project-roles";
import type { ProjectDto, UserDto } from "@/domain/types";
import type { MembershipOutcome } from "@/application/ports";
import { projectsRepo } from "@/infrastructure/repositories/projects.repo";
import { usersRepo } from "@/infrastructure/repositories/users.repo";
import { fail, ok, type ActionResult } from "@/lib/action-result";

function membershipResult(outcome: MembershipOutcome): ActionResult<void> {
  if (outcome === "missing") return fail("Korisnik nije član projekta");
  if (outcome === "last-admin") return fail("Projekat mora imati bar jednog administratora");
  return ok(undefined);
}

export const projectsService = {
  listForUser: (userId: string) => projectsRepo.listForUser(userId),
  listTrashForUser: (userId: string) => projectsRepo.listTrashForUser(userId),
  findForMember: (projectId: string, userId: string, includeTrashed?: boolean) =>
    projectsRepo.findForMember(projectId, userId, includeTrashed),
  members: (projectId: string) => projectsRepo.members(projectId),
  isMember: (projectId: string, userId: string) => projectsRepo.isMember(projectId, userId),

  async create(userId: string, name: string): Promise<ActionResult<ProjectDto>> {
    return ok(await projectsRepo.create(userId, name, projectKeyFromName(name)));
  },

  /**
   * Adds an existing account by its exact email address. There is no user
   * directory to browse: with open registration it would expose every account.
   */
  async addMemberByEmail(projectId: string, email: string, role: ProjectRole): Promise<ActionResult<UserDto>> {
    const user = await usersRepo.findByEmail(email);
    if (!user) return fail("Ne postoji nalog sa tom adresom. Pošaljite pozivni link.");
    const added = await projectsRepo.addMember(projectId, user.id, role);
    if (!added) return fail("Korisnik je već član ovog projekta");
    return ok(user);
  },

  async setMemberRole(projectId: string, userId: string, role: ProjectRole): Promise<ActionResult<void>> {
    return membershipResult(await projectsRepo.setMemberRole(projectId, userId, role));
  },

  /** The member's stories and comments stay; only the membership is removed. */
  async removeMember(projectId: string, userId: string): Promise<ActionResult<void>> {
    return membershipResult(await projectsRepo.removeMember(projectId, userId));
  },

  /** Weekly hours this member can spend during a sprint. NULL clears the value. */
  async setMemberCapacity(
    projectId: string,
    userId: string,
    weeklyCapacityHours: number | null,
  ): Promise<ActionResult<void>> {
    if (!(await projectsRepo.isMember(projectId, userId))) return fail("Korisnik nije član projekta");
    await projectsRepo.setMemberCapacity(projectId, userId, weeklyCapacityHours);
    return ok(undefined);
  },

  findByPublicToken: (token: string) => projectsRepo.findByPublicToken(token),

  /** A new token invalidates the previous public link. */
  async enablePublicLink(projectId: string): Promise<string> {
    const token = crypto.randomUUID();
    await projectsRepo.setPublicToken(projectId, token);
    return token;
  },

  disablePublicLink: (projectId: string) => projectsRepo.setPublicToken(projectId, null),
  setRepoUrl: (projectId: string, url: string | null) => projectsRepo.setRepoUrl(projectId, url),

  async softDelete(projectId: string): Promise<ActionResult<void>> {
    await projectsRepo.softDelete(projectId);
    return ok(undefined);
  },

  async restore(projectId: string): Promise<ActionResult<void>> {
    return (await projectsRepo.restore(projectId)) ? ok(undefined) : fail("Projekat nije u korpi");
  },

  async permanentDelete(projectId: string): Promise<ActionResult<void>> {
    return (await projectsRepo.permanentDelete(projectId)) ? ok(undefined) : fail("Projekat nije u korpi");
  },
};
