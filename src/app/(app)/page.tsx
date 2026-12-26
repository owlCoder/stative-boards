import { boardService } from "@/application/board.service";
import { projectsService } from "@/application/projects.service";
import { ProjectsView } from "@/features/projects/ProjectsView";
import { requirePageSession } from "@/lib/guards";

export default async function ProjectsPage() {
  const { user } = await requirePageSession();
  const [projects, mine] = await Promise.all([projectsService.listForUser(user.id), boardService.myWork(user.id)]);
  return <ProjectsView projects={projects} mine={mine} today={new Date().toLocaleDateString("sv-SE")} />;
}
