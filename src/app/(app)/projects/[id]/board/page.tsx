import { boardService } from "@/application/board.service";
import { projectsService } from "@/application/projects.service";
import { sprintsService } from "@/application/sprints.service";
import { BoardView } from "@/features/board/BoardView";
import { requireProjectPageAccess } from "@/lib/project-access";

export default async function BoardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, canEdit, canManage } = await requireProjectPageAccess(id);
  const [columns, members, sprints] = await Promise.all([
    boardService.getBoard(id),
    projectsService.members(id),
    sprintsService.listByProject(id),
  ]);
  const steps = await boardService.getSteps(columns.flatMap((column) => column.stories.map((story) => story.id)));
  return (
    <BoardView
      projectId={id}
      columns={columns}
      members={members}
      sprints={sprints}
      steps={steps}
      today={new Date().toLocaleDateString("sv-SE")}
      currentUserId={user.id}
      canEdit={canEdit}
      canManage={canManage}
    />
  );
}
