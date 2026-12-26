import { attachmentsService } from "@/application/attachments.service";
import { requireProjectViewer } from "@/lib/guards";

/** Only these are shown in the browser; everything else is downloaded. */
const INLINE = new Set(["image/png", "image/jpeg", "image/gif", "image/webp"]);

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const attachment = await attachmentsService.find(id);
  if (!attachment) return new Response(null, { status: 404 });
  try {
    await requireProjectViewer(attachment.projectId);
  } catch {
    // The same answer as for a file that does not exist.
    return new Response(null, { status: 404 });
  }
  const data = await attachmentsService.content(id);
  if (!data) return new Response(null, { status: 404 });

  const inline = INLINE.has(attachment.mimeType) && !new URL(request.url).searchParams.has("download");
  const name = encodeURIComponent(attachment.fileName).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`);
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": inline ? attachment.mimeType : "application/octet-stream",
      "Content-Length": String(data.length),
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${name}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
