import type { ProjectRole } from "@/domain/services/project-roles";

export interface ProjectDto {
  id: string;
  name: string;
  /** Prefix of story keys, e.g. "SB". */
  key: string;
  /** The signed-in user's role, where the query is scoped to a user. */
  role?: ProjectRole;
  /** Token for the public read-only board view; NULL = disabled. */
  publicToken: string | null;
  /** Public GitHub repo linked to the project; NULL = not linked. */
  repoUrl: string | null;
  /** Soft-delete marker; NULL = active project. */
  deletedAt: Date | null;
  memberCount?: number;
  /** Stories in total and finished ones, for the progress glyph. */
  storyCount?: number;
  doneCount?: number;
}

export interface ProjectMemberDto {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  role: ProjectRole;
  /** Hours per week available during a sprint. NULL = not set. */
  weeklyCapacityHours: number | null;
}

export function projectDisplayName(project: Pick<ProjectDto, "name">): string {
  return project.name ?? "—";
}
