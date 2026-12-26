import { asc, count, eq, sql } from "drizzle-orm";
import type { AttachmentsRepo } from "@/application/ports";
import { db } from "@/infrastructure/db/client";
import { attachments, stories } from "@/infrastructure/db/schema";

/** Everything but the bytes. */
const meta = {
  id: attachments.id,
  storyId: attachments.storyId,
  uploaderId: attachments.uploaderId,
  uploaderName: attachments.uploaderName,
  fileName: attachments.fileName,
  mimeType: attachments.mimeType,
  size: attachments.size,
  createdAt: sql<string>`to_char(${attachments.createdAt}, 'DD.MM.YYYY. HH24:MI')`,
};

export const attachmentsRepo: AttachmentsRepo = {
  list: (storyId) =>
    db.select(meta).from(attachments).where(eq(attachments.storyId, storyId)).orderBy(asc(attachments.createdAt), asc(attachments.id)),

  async find(id) {
    const rows = await db
      .select({ ...meta, projectId: stories.projectId })
      .from(attachments)
      .innerJoin(stories, eq(stories.id, attachments.storyId))
      .where(eq(attachments.id, id))
      .limit(1);
    return rows[0] ?? null;
  },

  async content(id) {
    const rows = await db.select({ data: attachments.data }).from(attachments).where(eq(attachments.id, id)).limit(1);
    return rows[0]?.data ?? null;
  },

  add: (input, maximum) =>
    db.transaction(async (tx) => {
      // Two uploads at once must not both pass the limit.
      await tx.select({ id: stories.id }).from(stories).where(eq(stories.id, input.storyId)).for("update");
      const [{ total }] = await tx.select({ total: count() }).from(attachments).where(eq(attachments.storyId, input.storyId));
      if (total >= maximum) return false;
      await tx.insert(attachments).values({ ...input, size: input.data.length });
      return true;
    }),

  async remove(id) {
    await db.delete(attachments).where(eq(attachments.id, id));
  },
};
