import { projectsService } from "@/application/projects.service";
import { AppShell } from "@/features/shell/AppShell";
import { requirePageSession } from "@/lib/guards";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requirePageSession();
  const projects = await projectsService.listForUser(user.id);
  return (
    <AppShell userName={user.name} projects={projects}>
      {children}
    </AppShell>
  );
}
