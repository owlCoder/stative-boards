import { notificationsService } from "@/application/notifications.service";
import { resolveSession } from "@/lib/guards";

/** A plain read, so polling never queues behind the user's server actions. */
export async function GET() {
  const session = await resolveSession();
  if (!session) return new Response(null, { status: 401 });
  return Response.json(
    { unread: await notificationsService.unread(session.user.id) },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
