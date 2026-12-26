import { boardService } from "@/application/board.service";
import { labelsService } from "@/application/labels.service";
import { projectsService } from "@/application/projects.service";
import { SettingsView } from "@/features/board/SettingsView";
import { requireProjectPageAccess } from "@/lib/project-access";

export default async function SettingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, project, canManage } = await requireProjectPageAccess(id);
  const [members, columns, labels] = await Promise.all([
    projectsService.members(id),
    boardService.getColumns(id),
    labelsService.list(id),
  ]);
  return (
    <SettingsView project={project} members={members} columns={columns} labels={labels} currentUserId={user.id} canManage={canManage} />
  );
}
