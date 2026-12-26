import { notificationsService } from "@/application/notifications.service";
import { projectsService } from "@/application/projects.service";
import { AppShell } from "@/features/shell/AppShell";
import { requirePageSession } from "@/lib/guards";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requirePageSession();
  const [projects, unread] = await Promise.all([
    projectsService.listForUser(user.id),
    notificationsService.unread(user.id),
  ]);
  return (
    <AppShell userName={user.name} projects={projects} unreadCount={unread}>
      {children}
    </AppShell>
  );
}
