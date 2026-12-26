export type NotificationType = "assigned" | "comment";

export interface NotificationDto {
  id: string;
  type: NotificationType;
  actorName: string;
  excerpt: string;
  read: boolean;
  createdAt: string;
  projectId: string;
  projectName: string;
  storyId: string;
  storyKey: string;
  storyTitle: string;
  columnId: string | null;
  sprintId: string | null;
}
