"use server";

import { z } from "zod";
import { attachmentsService } from "@/application/attachments.service";
import { boardService } from "@/application/board.service";
import { canAdminister } from "@/domain/services/project-roles";
import type { AttachmentDto } from "@/domain/types";
import { ok, type ActionResult } from "@/lib/action-result";
import { requireProjectMember, requireProjectViewer } from "@/lib/guards";
import { revalidateBoard } from "@/lib/revalidate";
import { runAction } from "./helpers";

const idSchema = z.string().min(1);

export async function getAttachmentsAction(projectId: unknown, storyId: unknown): Promise<ActionResult<AttachmentDto[]>> {
  return runAction(async () => {
    const pid = idSchema.parse(projectId);
    await requireProjectViewer(pid);
    const story = await boardService.getProjectStory(pid, idSchema.parse(storyId));
    if (!story.ok) return story;
    return ok(await attachmentsService.list(story.data.id));
  });
}

export async function deleteAttachmentAction(projectId: unknown, attachmentId: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const pid = idSchema.parse(projectId);
    const { user, role } = await requireProjectMember(pid);
    const result = await attachmentsService.remove(pid, idSchema.parse(attachmentId), user.id, canAdminister(role));
    if (result.ok) revalidateBoard(pid);
    return result;
  });
}
