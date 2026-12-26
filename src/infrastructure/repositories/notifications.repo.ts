import { and, count, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import type { NotificationsRepo } from "@/application/ports";
import { db } from "@/infrastructure/db/client";
import { comments, notifications, projectMembers, projects, stories } from "@/infrastructure/db/schema";

const visibleTo = (userId: string) =>
  and(eq(projectMembers.projectId, notifications.projectId), eq(projectMembers.userId, userId));

export const notificationsRepo: NotificationsRepo = {
  async add(rows) {
    if (rows.length > 0) await db.insert(notifications).values(rows);
  },

  list: (userId, limit) =>
    db
      .select({
        id: notifications.id,
        type: notifications.type,
        actorName: notifications.actorName,
        excerpt: notifications.excerpt,
        read: sql<boolean>`${notifications.readAt} is not null`,
        createdAt: sql<string>`to_char(${notifications.createdAt}, 'DD.MM.YYYY. HH24:MI')`,
        projectId: notifications.projectId,
        projectName: projects.name,
        storyId: notifications.storyId,
        storyKey: sql<string>`${projects.key} || '-' || ${stories.number}`,
        storyTitle: stories.title,
        columnId: stories.columnId,
        sprintId: stories.sprintId,
      })
      .from(notifications)
      .innerJoin(projects, and(eq(projects.id, notifications.projectId), isNull(projects.deletedAt)))
      .innerJoin(projectMembers, visibleTo(userId))
      .innerJoin(stories, eq(stories.id, notifications.storyId))
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt), desc(notifications.id))
      .limit(limit),

  async unread(userId) {
    const [{ total }] = await db
      .select({ total: count() })
      .from(notifications)
      .innerJoin(projects, and(eq(projects.id, notifications.projectId), isNull(projects.deletedAt)))
      .innerJoin(projectMembers, visibleTo(userId))
      .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
    return total;
  },

  async markRead(userId, id) {
    await db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(and(eq(notifications.id, id), eq(notifications.userId, userId), isNull(notifications.readAt)));
  },

  async markAllRead(userId) {
    await db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  },

  async participants(storyId) {
    const [story] = await db
      .select({ projectId: stories.projectId, assigneeId: stories.assigneeId, authorId: stories.authorId })
      .from(stories)
      .where(eq(stories.id, storyId));
    if (!story) return [];
    const commenters = await db.select({ id: comments.authorId }).from(comments).where(eq(comments.storyId, storyId));
    const ids = [...new Set([story.assigneeId, story.authorId, ...commenters.map((row) => row.id)])].filter(
      (id): id is string => id !== null,
    );
    if (ids.length === 0) return [];
    const members = await db
      .select({ id: projectMembers.userId })
      .from(projectMembers)
      .where(and(eq(projectMembers.projectId, story.projectId), inArray(projectMembers.userId, ids)));
    return members.map((member) => member.id);
  },
};
