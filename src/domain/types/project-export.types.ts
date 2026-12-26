import type { LabelDto } from "@/domain/types/label.types";
import type { BoardColumnDto } from "@/domain/types/story.types";
import type { ProjectMemberDto } from "@/domain/types/project.types";
import type { ProjectEventType } from "@/domain/types/event.types";

export interface ProjectExportMember extends ProjectMemberDto {
  joinedAt: string;
}

export interface ProjectExportSprint {
  id: string;
  projectId: string;
  name: string;
  goal: string | null;
  startDate: string;
  endDate: string;
  status: "planned" | "active" | "completed";
  createdAt: string;
  storyCount: number;
  totalHours: number;
}

export interface ProjectExportStory {
  id: string;
  projectId: string;
  columnId: string | null;
  columnName: string | null;
  number: number;
  sprintId: string | null;
  sprintName: string | null;
  title: string;
  description: string | null;
  position: number;
  authorId: string | null;
  authorName: string;
  authorEmail: string;
  assigneeId: string | null;
  assigneeName: string | null;
  assigneeEmail: string | null;
  estimatedHours: number | null;
  priority: "low" | "medium" | "high";
  type: "story" | "bug";
  severity: "low" | "medium" | "high" | null;
  bugStatus: "open" | "confirmed" | "not_a_bug" | "resolved" | null;
  dueDate: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectExportTask {
  id: string;
  storyId: string;
  title: string;
  done: boolean;
  position: number;
  createdAt: string;
}

export interface ProjectExportComment {
  id: string;
  storyId: string;
  authorId: string | null;
  authorName: string;
  authorEmail: string;
  body: string;
  createdAt: string;
}

export interface ProjectExportRetrospective {
  id: string;
  sprintId: string;
  authorId: string | null;
  authorName: string;
  authorEmail: string;
  category: "good" | "bad";
  body: string;
  createdAt: string;
}

export interface ProjectExportActivity {
  id: string;
  projectId: string;
  actorId: string | null;
  actorName: string;
  actorEmail: string;
  type: ProjectEventType;
  storyId: string | null;
  detail: string;
  createdAt: string;
}

export interface ProjectExportData {
  formatVersion: 2;
  exportedAt: string;
  project: {
    id: string;
    name: string;
    key: string;
    githubRepo: string | null;
    createdAt: string;
  };
  members: ProjectExportMember[];
  columns: BoardColumnDto[];
  sprints: ProjectExportSprint[];
  stories: ProjectExportStory[];
  tasks: ProjectExportTask[];
  comments: ProjectExportComment[];
  retrospectives: ProjectExportRetrospective[];
  activities: ProjectExportActivity[];
  labels: LabelDto[];
  storyLabels: { storyId: string; labelId: string }[];
}
