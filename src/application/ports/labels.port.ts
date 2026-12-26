import type { LabelDto } from "@/domain/types";
import type { LabelInput } from "@/domain/validation/label.schema";

export interface LabelsRepo {
  list(projectId: string): Promise<LabelDto[]>;
  create(projectId: string, input: LabelInput): Promise<LabelDto>;
  update(projectId: string, labelId: string, input: LabelInput): Promise<void>;
  remove(projectId: string, labelId: string): Promise<void>;
  setForStory(storyId: string, labelIds: string[]): Promise<void>;
  /** Which task carries which label, for the whole project. */
  links(projectId: string): Promise<{ storyId: string; labelId: string }[]>;
}
