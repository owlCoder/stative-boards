import { projectsService } from "@/application/projects.service";
import { ProjectsView } from "@/features/projects/ProjectsView";
import { requirePageSession } from "@/lib/guards";

export default async function ProjectsPage() {
  const { user } = await requirePageSession();
  return <ProjectsView projects={await projectsService.listForUser(user.id)} />;
}
