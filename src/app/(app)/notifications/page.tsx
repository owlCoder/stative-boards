import { notificationsService } from "@/application/notifications.service";
import { NotificationsView } from "@/features/notifications/NotificationsView";
import { requirePageSession } from "@/lib/guards";

export default async function NotificationsPage() {
  const { user } = await requirePageSession();
  return <NotificationsView items={await notificationsService.list(user.id)} />;
}
