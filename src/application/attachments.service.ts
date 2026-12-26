import { boardService } from "@/application/board.service";
import { cleanFileName, sniffImage } from "@/domain/services/attachment-file";
import { MAX_ATTACHMENT_BYTES, MAX_ATTACHMENTS_PER_STORY } from "@/domain/types";
import { attachmentsRepo } from "@/infrastructure/repositories/attachments.repo";
import { fail, ok, type ActionResult } from "@/lib/action-result";

export const attachmentsService = {
  list: (storyId: string) => attachmentsRepo.list(storyId),

  async add(
    projectId: string,
    storyId: string,
    uploader: { id: string; name: string },
    file: { name: string; data: Buffer },
  ): Promise<ActionResult<void>> {
    const story = await boardService.getProjectStory(projectId, storyId);
    if (!story.ok) return story;
    if (file.data.length === 0) return fail("Datoteka je prazna");
    if (file.data.length > MAX_ATTACHMENT_BYTES) return fail("Datoteka je veća od 10 MB");
    const added = await attachmentsRepo.add(
      {
        storyId,
        uploaderId: uploader.id,
        uploaderName: uploader.name,
        fileName: cleanFileName(file.name),
        mimeType: sniffImage(file.data) ?? "application/octet-stream",
        data: file.data,
      },
      MAX_ATTACHMENTS_PER_STORY,
    );
    return added ? ok(undefined) : fail("Zadatak može imati najviše 20 priloga");
  },

  /** The file and the project it belongs to, for the access check. */
  find: (id: string) => attachmentsRepo.find(id),
  content: (id: string) => attachmentsRepo.content(id),

  async remove(projectId: string, id: string, byUserId: string, canModerate: boolean): Promise<ActionResult<void>> {
    const attachment = await attachmentsRepo.find(id);
    if (!attachment || attachment.projectId !== projectId) return fail("Prilog ne postoji");
    if (!canModerate && attachment.uploaderId !== byUserId) return fail("Možete brisati samo svoje priloge");
    await attachmentsRepo.remove(id);
    return ok(undefined);
  },
};
