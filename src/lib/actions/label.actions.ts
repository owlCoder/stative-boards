"use server";

import { z } from "zod";
import { labelsService } from "@/application/labels.service";
import { labelIdsSchema, labelSchema } from "@/domain/validation/label.schema";
import type { LabelDto } from "@/domain/types";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { requireProjectAdmin, requireProjectMember } from "@/lib/guards";
import { revalidateBoard } from "@/lib/revalidate";
import { runAction } from "./helpers";

const idSchema = z.string().min(1);

export async function createLabelAction(projectId: unknown, input: unknown): Promise<ActionResult<LabelDto>> {
  return runAction(async () => {
    const pid = idSchema.parse(projectId);
    await requireProjectMember(pid);
    const parsed = labelSchema.safeParse(input);
    if (!parsed.success) return fail(parsed.error.issues[0].message);
    const result = await labelsService.create(pid, parsed.data);
    if (result.ok) revalidateBoard(pid);
    return result;
  });
}

export async function updateLabelAction(projectId: unknown, labelId: unknown, input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const pid = idSchema.parse(projectId);
    await requireProjectAdmin(pid);
    const parsed = labelSchema.safeParse(input);
    if (!parsed.success) return fail(parsed.error.issues[0].message);
    const result = await labelsService.update(pid, idSchema.parse(labelId), parsed.data);
    if (result.ok) revalidateBoard(pid);
    return result;
  });
}

export async function deleteLabelAction(projectId: unknown, labelId: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const pid = idSchema.parse(projectId);
    await requireProjectAdmin(pid);
    await labelsService.remove(pid, idSchema.parse(labelId));
    revalidateBoard(pid);
    return ok(undefined);
  });
}

export async function setStoryLabelsAction(projectId: unknown, storyId: unknown, labelIds: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const pid = idSchema.parse(projectId);
    await requireProjectMember(pid);
    const parsed = labelIdsSchema.safeParse(labelIds);
    if (!parsed.success) return fail(parsed.error.issues[0].message);
    const result = await labelsService.setForStory(pid, idSchema.parse(storyId), parsed.data);
    if (result.ok) revalidateBoard(pid);
    return result;
  });
}
