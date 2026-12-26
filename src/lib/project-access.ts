import { notFound } from "next/navigation";
import { projectsService } from "@/application/projects.service";
import { canAdminister, canEdit } from "@/domain/services/project-roles";
import type { ProjectDto } from "@/domain/types";
import { requirePageSession, type SessionUser } from "@/lib/guards";

export interface ProjectPageContext {
  user: SessionUser;
  project: ProjectDto;
  /** Administrator: settings, people, columns, export. */
  canManage: boolean;
  /** Member or administrator: may change stories and sprints. */
  canEdit: boolean;
}

/** Server-side access check for project pages. */
export async function requireProjectPageAccess(projectId: string): Promise<ProjectPageContext> {
  const { user } = await requirePageSession();
  const project = await projectsService.findForMember(projectId, user.id);
  if (!project?.role) notFound();
  return { user, project, canManage: canAdminister(project.role), canEdit: canEdit(project.role) };
}
