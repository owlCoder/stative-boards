import { boardService } from "@/application/board.service";
import { labelsService } from "@/application/labels.service";
import { projectsService } from "@/application/projects.service";
import { sprintsService } from "@/application/sprints.service";
import { SprintsView } from "@/features/board/SprintsView";
import { requireProjectPageAccess } from "@/lib/project-access";

export default async function SprintsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, canEdit, canManage } = await requireProjectPageAccess(id);
  const [sprints, columns, members, labels] = await Promise.all([
    sprintsService.listByProject(id),
    boardService.getColumns(id),
    projectsService.members(id),
    labelsService.list(id),
  ]);
  const storiesBySprint = await sprintsService.getStoriesBySprints(sprints.map((sprint) => sprint.id));
  return (
    <SprintsView
      projectId={id}
      sprints={sprints}
      storiesBySprint={storiesBySprint}
      columns={columns}
      members={members}
      labels={labels}
      currentUserId={user.id}
      canEdit={canEdit}
      canManage={canManage}
    />
  );
}
