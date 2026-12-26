import { boardService } from "@/application/board.service";
import type { LabelDto } from "@/domain/types";
import type { LabelInput } from "@/domain/validation/label.schema";
import { labelsRepo } from "@/infrastructure/repositories/labels.repo";
import { fail, ok, type ActionResult } from "@/lib/action-result";

const MAX_LABELS_PER_PROJECT = 30;

const sameName = (a: string, b: string) => a.toLocaleLowerCase() === b.toLocaleLowerCase();

export const labelsService = {
  list: (projectId: string) => labelsRepo.list(projectId),

  async create(projectId: string, input: LabelInput): Promise<ActionResult<LabelDto>> {
    const existing = await labelsRepo.list(projectId);
    if (existing.some((label) => sameName(label.name, input.name))) return fail("Oznaka sa tim nazivom već postoji");
    if (existing.length >= MAX_LABELS_PER_PROJECT) return fail("Projekat može imati najviše 30 oznaka");
    return ok(await labelsRepo.create(projectId, input));
  },

  async update(projectId: string, labelId: string, input: LabelInput): Promise<ActionResult<void>> {
    const existing = await labelsRepo.list(projectId);
    if (!existing.some((label) => label.id === labelId)) return fail("Oznaka ne postoji");
    if (existing.some((label) => label.id !== labelId && sameName(label.name, input.name))) {
      return fail("Oznaka sa tim nazivom već postoji");
    }
    await labelsRepo.update(projectId, labelId, input);
    return ok(undefined);
  },

  async remove(projectId: string, labelId: string): Promise<ActionResult<void>> {
    await labelsRepo.remove(projectId, labelId);
    return ok(undefined);
  },

  /** Replaces the labels of a task; both must belong to the project. */
  async setForStory(projectId: string, storyId: string, labelIds: string[]): Promise<ActionResult<void>> {
    const story = await boardService.getProjectStory(projectId, storyId);
    if (!story.ok) return story;
    const known = new Set((await labelsRepo.list(projectId)).map((label) => label.id));
    const unique = [...new Set(labelIds)];
    if (unique.some((id) => !known.has(id))) return fail("Oznaka ne postoji");
    await labelsRepo.setForStory(storyId, unique);
    return ok(undefined);
  },
};
