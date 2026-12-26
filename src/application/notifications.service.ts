import type { StoryDto } from "@/domain/types";
import { notificationsRepo } from "@/infrastructure/repositories/notifications.repo";

type Actor = { id: string; name: string };

const excerpt = (text: string) => {
  const line = text.replace(/\s+/g, " ").trim();
  return line.length > 160 ? `${line.slice(0, 159)}…` : line;
};

/** Nobody is told about what they did themselves. */
export const notificationsService = {
  list: (userId: string) => notificationsRepo.list(userId, 100),
  unread: (userId: string) => notificationsRepo.unread(userId),
  markRead: (userId: string, id: string) => notificationsRepo.markRead(userId, id),
  markAllRead: (userId: string) => notificationsRepo.markAllRead(userId),

  async assigned(story: Pick<StoryDto, "id" | "projectId">, actor: Actor, assigneeId: string) {
    if (assigneeId === actor.id) return;
    await notificationsRepo.add([
      { userId: assigneeId, type: "assigned", projectId: story.projectId, storyId: story.id, actorName: actor.name, excerpt: "" },
    ]);
  },

  async commented(story: Pick<StoryDto, "id" | "projectId">, actor: Actor, body: string) {
    const recipients = (await notificationsRepo.participants(story.id)).filter((id) => id !== actor.id);
    await notificationsRepo.add(
      recipients.map((userId) => ({
        userId,
        type: "comment" as const,
        projectId: story.projectId,
        storyId: story.id,
        actorName: actor.name,
        excerpt: excerpt(body),
      })),
    );
  },
};
