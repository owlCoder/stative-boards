import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { projectsService } from "@/application/projects.service";
import { usersService } from "@/application/users.service";
import { hasRole, type ProjectRole } from "@/domain/services/project-roles";
import { fullName, type ProjectDto, type UserDto } from "@/domain/types";

export interface SessionUser {
  id: string;
  name: string;
}

export class UnauthorizedError extends Error {
  constructor(message = "Nemate dozvolu za ovu radnju") {
    super(message);
  }
}

export interface Session {
  user: SessionUser;
  profile: UserDto;
}

/** The session, verified against the database; one lookup per request. */
export const resolveSession = cache(async (): Promise<Session | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const profile = await usersService.getById(session.user.id);
  if (!profile) return null;
  return { user: { id: profile.id, name: fullName(profile) }, profile };
});

/** Page-side variant: without a session, go to the sign-in page. */
export async function requirePageSession(): Promise<Session> {
  const session = await resolveSession();
  if (!session) redirect("/login");
  return session;
}

export async function requireUser(): Promise<SessionUser> {
  const session = await resolveSession();
  if (!session) throw new UnauthorizedError("Niste prijavljeni");
  return session.user;
}

export interface ProjectAccess {
  user: SessionUser;
  project: ProjectDto;
  role: ProjectRole;
}

/**
 * Projects are private: someone who is not a member gets the same answer as for
 * a project that does not exist.
 */
export async function requireProjectRole(
  projectId: string,
  minimum: ProjectRole,
  options: { includeTrashed?: boolean } = {},
): Promise<ProjectAccess> {
  const user = await requireUser();
  const project = await projectsService.findForMember(projectId, user.id, options.includeTrashed);
  if (!project?.role) throw new UnauthorizedError("Projekat ne postoji");
  if (!hasRole(project.role, minimum)) throw new UnauthorizedError();
  return { user, project, role: project.role };
}

export const requireProjectViewer = (projectId: string) => requireProjectRole(projectId, "viewer");
export const requireProjectMember = (projectId: string) => requireProjectRole(projectId, "member");
export const requireProjectAdmin = (projectId: string) => requireProjectRole(projectId, "admin");
