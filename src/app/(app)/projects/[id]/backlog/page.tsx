import { boardService } from "@/application/board.service";
import { projectsService } from "@/application/projects.service";
import { sprintsService } from "@/application/sprints.service";
import { BacklogView } from "@/features/board/BacklogView";
import { requireProjectPageAccess } from "@/lib/project-access";

export default async function BacklogPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, canEdit, canManage } = await requireProjectPageAccess(id);
  const [stories, columns, members, sprints] = await Promise.all([
    boardService.getBacklog(id),
    boardService.getColumns(id),
    projectsService.members(id),
    sprintsService.listByProject(id),
  ]);
  return (
    <BacklogView
      projectId={id}
      stories={stories}
      columns={columns}
      members={members}
      sprints={sprints}
      currentUserId={user.id}
      canEdit={canEdit}
      canManage={canManage}
    />
  );
}
