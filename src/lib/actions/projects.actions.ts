"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  createProjectSchema,
  projectRoleSchema,
  repoUrlSchema,
  weeklyCapacitySchema,
} from "@/domain/validation/project.schema";
import { emailSchema } from "@/domain/validation/user.schema";
import { revalidateBoard } from "@/lib/revalidate";
import { projectsService } from "@/application/projects.service";
import { invitesService } from "@/application/invites.service";
import { eventsService } from "@/application/events.service";
import { usersService } from "@/application/users.service";
import { fullName } from "@/domain/types";
import {
  requireProjectAdmin,
  requireProjectRole,
  requireProjectViewer,
  requireUser,
} from "@/lib/guards";
import { ok, fail, type ActionResult } from "@/lib/action-result";
import { runAction } from "./helpers";

const idSchema = z.string().min(1);

export async function addProjectMemberAction(
  projectId: unknown,
  email: unknown,
  role: unknown,
): Promise<ActionResult> {
  return runAction(async () => {
    const id = idSchema.parse(projectId);
    const { user } = await requireProjectAdmin(id);
    const address = emailSchema.safeParse(email);
    if (!address.success) return fail(address.error.issues[0].message);
    const result = await projectsService.addMemberByEmail(id, address.data, projectRoleSchema.parse(role));
    if (!result.ok) return result;
    await eventsService.log(id, user.id, "member_added", fullName(result.data));
    revalidatePath("/");
    revalidateBoard(id);
    return ok(undefined);
  });
}

export async function setMemberRoleAction(
  projectId: unknown,
  userId: unknown,
  role: unknown,
): Promise<ActionResult> {
  return runAction(async () => {
    const id = idSchema.parse(projectId);
    await requireProjectAdmin(id);
    const result = await projectsService.setMemberRole(id, idSchema.parse(userId), projectRoleSchema.parse(role));
    if (!result.ok) return result;
    revalidatePath("/");
    revalidateBoard(id);
    return ok(undefined);
  });
}

/** Administrators remove anyone; every member may leave. */
export async function removeProjectMemberAction(
  projectId: unknown,
  userId: unknown,
): Promise<ActionResult> {
  return runAction(async () => {
    const id = idSchema.parse(projectId);
    const memberId = idSchema.parse(userId);
    const { user } = await requireProjectViewer(id);
    if (memberId !== user.id) await requireProjectAdmin(id);
    const member = await usersService.getById(memberId);
    const result = await projectsService.removeMember(id, memberId);
    if (!result.ok) return result;
    await eventsService.log(id, user.id, "member_removed", member ? fullName(member) : "");
    revalidatePath("/");
    revalidateBoard(id);
    return ok(undefined);
  });
}

export async function createInviteAction(
  projectId: unknown,
  role: unknown,
): Promise<ActionResult<{ token: string }>> {
  return runAction(async () => {
    const id = idSchema.parse(projectId);
    const { user } = await requireProjectAdmin(id);
    return ok({ token: await invitesService.create(id, user.id, projectRoleSchema.parse(role)) });
  });
}

export async function revokeInvitesAction(projectId: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const id = idSchema.parse(projectId);
    await requireProjectAdmin(id);
    await invitesService.revokeAll(id);
    return ok(undefined);
  });
}

export async function acceptInviteAction(token: unknown): Promise<ActionResult<{ projectId: string }>> {
  return runAction(async () => {
    const user = await requireUser();
    const result = await invitesService.accept(idSchema.parse(token), user.id);
    if (!result.ok) return result;
    if (result.data.joined) {
      await eventsService.log(result.data.projectId, user.id, "member_added", user.name);
    }
    revalidatePath("/");
    return ok({ projectId: result.data.projectId });
  });
}

/** Weekly sprint capacity for one member. NULL clears it. */
export async function setMemberCapacityAction(
  projectId: unknown,
  userId: unknown,
  weeklyCapacityHours: unknown,
): Promise<ActionResult> {
  return runAction(async () => {
    const id = idSchema.parse(projectId);
    await requireProjectAdmin(id);
    const memberId = idSchema.parse(userId);
    const parsed = weeklyCapacitySchema.safeParse(weeklyCapacityHours);
    if (!parsed.success) return fail(parsed.error.issues[0].message);
    const result = await projectsService.setMemberCapacity(id, memberId, parsed.data);
    if (!result.ok) return result;
    revalidateBoard(id);
    return ok(undefined);
  });
}

export async function getProjectMembersAction(
  projectId: unknown,
): Promise<ActionResult<Awaited<ReturnType<typeof projectsService.members>>>> {
  return runAction(async () => {
    const id = idSchema.parse(projectId);
    await requireProjectViewer(id);
    return ok(await projectsService.members(id));
  });
}

// ── Projects ─────────────────────────────────────────────────────────────────

export async function createProjectAction(
  input: unknown,
): Promise<ActionResult<{ projectId: string }>> {
  return runAction(async () => {
    const user = await requireUser();
    const parsed = createProjectSchema.safeParse(input);
    if (!parsed.success) return fail(parsed.error.issues[0].message);
    const result = await projectsService.create(user.id, parsed.data.name);
    if (!result.ok) return result;
    revalidatePath("/");
    return ok({ projectId: result.data.id });
  });
}

// ── Public read-only board link ─────────────────────────────────────────────

export async function enablePublicLinkAction(
  projectId: unknown,
): Promise<ActionResult<{ token: string }>> {
  return runAction(async () => {
    const id = idSchema.parse(projectId);
    await requireProjectAdmin(id);
    const token = await projectsService.enablePublicLink(id);
    revalidatePath(`/projects/${id}/board`);
    return ok({ token });
  });
}

export async function disablePublicLinkAction(projectId: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const id = idSchema.parse(projectId);
    await requireProjectAdmin(id);
    await projectsService.disablePublicLink(id);
    revalidatePath(`/projects/${id}/board`);
    return ok(undefined);
  });
}

// ── Public GitHub repo link ──────────────────────────────────────────────────

export async function setProjectRepoAction(projectId: unknown, url: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const id = idSchema.parse(projectId);
    const { user } = await requireProjectAdmin(id);
    const parsed = repoUrlSchema.safeParse(url);
    if (!parsed.success) return fail(parsed.error.issues[0].message);
    await projectsService.setRepoUrl(id, parsed.data);
    await eventsService.log(id, user.id, "repo_linked", parsed.data);
    revalidatePath(`/projects/${id}/board`);
    return ok(undefined);
  });
}

export async function clearProjectRepoAction(projectId: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const id = idSchema.parse(projectId);
    await requireProjectAdmin(id);
    await projectsService.setRepoUrl(id, null);
    revalidatePath(`/projects/${id}/board`);
    return ok(undefined);
  });
}

// ── Trash ────────────────────────────────────────────────────────────────────

export async function softDeleteProjectAction(projectId: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const id = idSchema.parse(projectId);
    await requireProjectAdmin(id);
    const result = await projectsService.softDelete(id);
    if (!result.ok) return result;
    revalidatePath("/");
    revalidatePath("/trash");
    return ok(undefined);
  });
}

export async function restoreProjectAction(projectId: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const id = idSchema.parse(projectId);
    await requireProjectRole(id, "admin", { includeTrashed: true });
    const result = await projectsService.restore(id);
    if (!result.ok) return result;
    revalidatePath("/");
    revalidatePath("/trash");
    return ok(undefined);
  });
}

export async function permanentDeleteProjectAction(projectId: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const id = idSchema.parse(projectId);
    await requireProjectRole(id, "admin", { includeTrashed: true });
    const result = await projectsService.permanentDelete(id);
    if (!result.ok) return result;
    revalidatePath("/trash");
    return ok(undefined);
  });
}
