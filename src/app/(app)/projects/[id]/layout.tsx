import { LiveRefresh } from "@/features/shell/LiveRefresh";
import { ProjectHeader } from "@/features/shell/ProjectHeader";
import { requireProjectPageAccess } from "@/lib/project-access";

export default async function ProjectLayout({ children, params }: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { project } = await requireProjectPageAccess(id);
  return (
    <>
      <LiveRefresh projectId={project.id} />
      <ProjectHeader project={project} />
      {children}
    </>
  );
}
