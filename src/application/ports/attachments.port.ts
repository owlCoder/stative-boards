import type { AttachmentDto } from "@/domain/types";

export interface NewAttachment {
  storyId: string;
  uploaderId: string;
  uploaderName: string;
  fileName: string;
  mimeType: string;
  data: Buffer;
}

export interface AttachmentsRepo {
  list(storyId: string): Promise<AttachmentDto[]>;
  find(id: string): Promise<(AttachmentDto & { projectId: string }) | null>;
  content(id: string): Promise<Buffer | null>;
  /** False when the task already holds as many files as it may. */
  add(input: NewAttachment, maximum: number): Promise<boolean>;
  remove(id: string): Promise<void>;
}
