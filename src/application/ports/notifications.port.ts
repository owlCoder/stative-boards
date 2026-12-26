import type { NotificationDto, NotificationType } from "@/domain/types";

export interface NewNotification {
  userId: string;
  type: NotificationType;
  projectId: string;
  storyId: string;
  actorName: string;
  excerpt: string;
}

export interface NotificationsRepo {
  add(rows: NewNotification[]): Promise<void>;
  /** Only for projects the user still belongs to and that are not in the trash. */
  list(userId: string, limit: number): Promise<NotificationDto[]>;
  unread(userId: string): Promise<number>;
  markRead(userId: string, id: string): Promise<void>;
  markAllRead(userId: string): Promise<void>;
  /** Members with a part in the task: assignee, author and everyone who commented. */
  participants(storyId: string): Promise<string[]>;
}
