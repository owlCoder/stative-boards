import { boardService } from "@/application/board.service";
import { labelsService } from "@/application/labels.service";
import { projectsService } from "@/application/projects.service";
import { sprintsService } from "@/application/sprints.service";
import { BacklogView } from "@/features/board/BacklogView";
import { requireProjectPageAccess } from "@/lib/project-access";

export default async function BacklogPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, canEdit, canManage } = await requireProjectPageAccess(id);
  const [stories, columns, members, sprints, labels] = await Promise.all([
    boardService.getBacklog(id),
    boardService.getColumns(id),
    projectsService.members(id),
    sprintsService.listByProject(id),
    labelsService.list(id),
  ]);
  return (
    <BacklogView
      projectId={id}
      stories={stories}
      columns={columns}
      members={members}
      sprints={sprints}
      labels={labels}
      currentUserId={user.id}
      canEdit={canEdit}
      canManage={canManage}
    />
  );
}
