"use server";

import { z } from "zod";
import { eventsService } from "@/application/events.service";
import { qaService } from "@/application/qa.service";
import { bugReportSchema, bugStatusSchema, qaSessionSchema, qaStatusSchema } from "@/domain/validation/qa.schema";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { requireProjectAdmin, requireProjectMember } from "@/lib/guards";
import { publishChange } from "@/lib/live";
import { revalidateBoard } from "@/lib/revalidate";
import { runAction } from "./helpers";

const idSchema = z.string().min(1);
const todayIso = () => new Date().toLocaleDateString("sv-SE");

/** Both sides of a session see it change. */
function touch(projectId: string, otherId?: string | null) {
  revalidateBoard(projectId);
  if (otherId) publishChange(otherId);
}

export async function createQaSessionAction(projectId: unknown, input: unknown): Promise<ActionResult<{ token: string }>> {
  return runAction(async () => {
    const pid = idSchema.parse(projectId);
    await requireProjectAdmin(pid);
    const parsed = qaSessionSchema.safeParse(input);
    if (!parsed.success) return fail(parsed.error.issues[0].message);
    const result = await qaService.create(pid, parsed.data, todayIso());
    if (result.ok) touch(pid);
    return result;
  });
}

export async function renewQaLinkAction(projectId: unknown, sessionId: unknown): Promise<ActionResult<{ token: string }>> {
  return runAction(async () => {
    const pid = idSchema.parse(projectId);
    await requireProjectAdmin(pid);
    return qaService.renewLink(pid, idSchema.parse(sessionId));
  });
}

export async function acceptQaSessionAction(token: unknown, testerProjectId: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const pid = idSchema.parse(testerProjectId);
    await requireProjectAdmin(pid);
    const result = await qaService.accept(idSchema.parse(token), pid);
    if (!result.ok) return result;
    touch(pid, result.data.testedProjectId);
    return ok(undefined);
  });
}

export async function setQaStatusAction(projectId: unknown, sessionId: unknown, status: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const pid = idSchema.parse(projectId);
    await requireProjectAdmin(pid);
    const result = await qaService.setStatus(pid, idSchema.parse(sessionId), qaStatusSchema.parse(status));
    if (!result.ok) return result;
    touch(pid, result.data.testerProjectId);
    return ok(undefined);
  });
}

export async function deleteQaSessionAction(projectId: unknown, sessionId: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const pid = idSchema.parse(projectId);
    await requireProjectAdmin(pid);
    const result = await qaService.remove(pid, idSchema.parse(sessionId));
    if (!result.ok) return result;
    touch(pid, result.data.testerProjectId);
    return ok(undefined);
  });
}

/** `projectId` is the testing project: its members report, without access to the tested one. */
export async function reportBugAction(projectId: unknown, sessionId: unknown, input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const pid = idSchema.parse(projectId);
    const { user } = await requireProjectMember(pid);
    const parsed = bugReportSchema.safeParse(input);
    if (!parsed.success) return fail(parsed.error.issues[0].message);
    const result = await qaService.report(pid, idSchema.parse(sessionId), user.id, parsed.data, todayIso());
    if (!result.ok) return result;
    await eventsService.log(result.data.testedProjectId, user.id, "story_created", parsed.data.title);
    touch(result.data.testedProjectId, pid);
    revalidateBoard(pid);
    return ok(undefined);
  });
}

export async function setBugStatusAction(projectId: unknown, storyId: unknown, status: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const pid = idSchema.parse(projectId);
    await requireProjectMember(pid);
    const result = await qaService.setBugStatus(pid, idSchema.parse(storyId), bugStatusSchema.parse(status));
    if (!result.ok) return result;
    touch(pid, result.data.testerProjectId);
    return ok(undefined);
  });
}
