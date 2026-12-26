import { subscribeToChanges } from "@/lib/live";
import { requireProjectViewer } from "@/lib/guards";

export const dynamic = "force-dynamic";

/** Server-sent events: one "change" message whenever the project is modified. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    await requireProjectViewer(id);
  } catch {
    return new Response(null, { status: 403 });
  }
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      const send = (text: string) => controller.enqueue(encoder.encode(text));
      send("retry: 5000\n\n");
      const unsubscribe = subscribeToChanges(id, () => send("data: change\n\n"));
      // Keeps proxies from closing an idle connection, and ends it periodically so
      // that access is checked again.
      const ping = setInterval(() => send(": ping\n\n"), 25_000);
      const expire = setTimeout(close, 10 * 60_000);
      function close() {
        unsubscribe();
        clearInterval(ping);
        clearTimeout(expire);
        request.signal.removeEventListener("abort", close);
        try {
          controller.close();
        } catch {
          // Already closed by the client.
        }
      }
      request.signal.addEventListener("abort", close);
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
