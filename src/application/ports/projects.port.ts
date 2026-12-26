import type { ProjectDto, ProjectMemberDto, ProjectExportMember } from "@/domain/types";
import type { ProjectRole } from "@/domain/services/project-roles";

/** Why a membership change was refused. */
export type MembershipOutcome = "ok" | "missing" | "last-admin";

export interface ProjectsRepo {
  /** Projects the user is a member of, without the ones in Trash. */
  listForUser(userId: string): Promise<ProjectDto[]>;
  /** Projects in Trash that the user administers. */
  listTrashForUser(userId: string): Promise<ProjectDto[]>;
  /** The project with the user's role; null when the user is not a member. */
  findForMember(id: string, userId: string, includeTrashed?: boolean): Promise<ProjectDto | null>;
  createdAt(id: string): Promise<Date | null>;
  findByPublicToken(token: string): Promise<ProjectDto | null>;
  setPublicToken(projectId: string, token: string | null): Promise<void>;
  setRepoUrl(projectId: string, url: string | null): Promise<void>;
  /** Creates a project with default board columns; the creator is its administrator. */
  create(userId: string, name: string, key: string): Promise<ProjectDto>;
  softDelete(id: string): Promise<void>;
  /** False when the project is not in Trash. */
  restore(id: string): Promise<boolean>;
  /** Removes a trashed project and everything in it; false when it is not in Trash. */
  permanentDelete(id: string): Promise<boolean>;
  members(projectId: string): Promise<ProjectMemberDto[]>;
  membersForExport(projectId: string): Promise<ProjectExportMember[]>;
  isMember(projectId: string, userId: string): Promise<boolean>;
  /** False when the user is already a member. */
  addMember(projectId: string, userId: string, role: ProjectRole): Promise<boolean>;
  setMemberRole(projectId: string, userId: string, role: ProjectRole): Promise<MembershipOutcome>;
  setMemberCapacity(projectId: string, userId: string, weeklyCapacityHours: number | null): Promise<void>;
  removeMember(projectId: string, userId: string): Promise<MembershipOutcome>;
}
