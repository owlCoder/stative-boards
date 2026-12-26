/** Project roles, as in Jira team-managed projects. There is no instance-wide role. */
export const PROJECT_ROLES = ["admin", "member", "viewer"] as const;
export type ProjectRole = (typeof PROJECT_ROLES)[number];

const RANK: Record<ProjectRole, number> = { viewer: 0, member: 1, admin: 2 };

export function hasRole(role: ProjectRole, minimum: ProjectRole): boolean {
  return RANK[role] >= RANK[minimum];
}

/** Administrators: settings, people, columns, public link, Trash, export. */
export const canAdminister = (role: ProjectRole) => hasRole(role, "admin");

/** Members: stories, checklists and sprints. Viewers only read and comment. */
export const canEdit = (role: ProjectRole) => hasRole(role, "member");
