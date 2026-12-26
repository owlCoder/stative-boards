import { and, asc, eq, sql } from "drizzle-orm";
import type { LabelsRepo } from "@/application/ports";
import type { LabelColor } from "@/domain/types";
import { db } from "@/infrastructure/db/client";
import { labels, storyLabels } from "@/infrastructure/db/schema";

const columns = { id: labels.id, name: labels.name, color: sql<LabelColor>`${labels.color}` };
const inProject = (projectId: string, labelId: string) =>
  and(eq(labels.id, labelId), eq(labels.projectId, projectId));

export const labelsRepo: LabelsRepo = {
  list: (projectId) =>
    db.select(columns).from(labels).where(eq(labels.projectId, projectId)).orderBy(asc(sql`lower(${labels.name})`)),

  async create(projectId, input) {
    const [label] = await db.insert(labels).values({ projectId, ...input }).returning(columns);
    return label;
  },

  async update(projectId, labelId, input) {
    await db.update(labels).set(input).where(inProject(projectId, labelId));
  },

  async remove(projectId, labelId) {
    await db.delete(labels).where(inProject(projectId, labelId));
  },

  links: (projectId) =>
    db
      .select({ storyId: storyLabels.storyId, labelId: storyLabels.labelId })
      .from(storyLabels)
      .innerJoin(labels, eq(labels.id, storyLabels.labelId))
      .where(eq(labels.projectId, projectId))
      .orderBy(asc(storyLabels.storyId), asc(storyLabels.labelId)),

  async setForStory(storyId, labelIds) {
    await db.transaction(async (tx) => {
      await tx.delete(storyLabels).where(eq(storyLabels.storyId, storyId));
      if (labelIds.length > 0) await tx.insert(storyLabels).values(labelIds.map((labelId) => ({ storyId, labelId })));
    });
  },
};
