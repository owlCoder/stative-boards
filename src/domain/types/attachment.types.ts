export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const MAX_ATTACHMENTS_PER_STORY = 20;

export interface AttachmentDto {
  id: string;
  storyId: string;
  uploaderId: string | null;
  uploaderName: string;
  fileName: string;
  mimeType: string;
  size: number;
  createdAt: string;
}
