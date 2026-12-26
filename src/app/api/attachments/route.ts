import { z } from "zod";
import { attachmentsService } from "@/application/attachments.service";
import { MAX_ATTACHMENT_BYTES } from "@/domain/types";
import { fail } from "@/lib/action-result";
import { runAction } from "@/lib/actions/helpers";
import { requireProjectMember } from "@/lib/guards";
import { revalidateBoard } from "@/lib/revalidate";
import { isSameOrigin } from "@/lib/same-origin";

const fields = z.object({ projectId: z.string().min(1), storyId: z.string().min(1) });
/** Room for the multipart envelope around the file. */
const MAX_REQUEST_BYTES = MAX_ATTACHMENT_BYTES + 64 * 1024;

/** File upload; a server action would cap it at the size meant for forms. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json(fail("Nemate dozvolu za ovu radnju"), { status: 403 });
  const length = Number(request.headers.get("content-length"));
  if (!length || length > MAX_REQUEST_BYTES) return Response.json(fail("Datoteka je veća od 10 MB"), { status: 413 });

  const result = await runAction(async () => {
    const form = await request.formData();
    const { projectId, storyId } = fields.parse({ projectId: form.get("projectId"), storyId: form.get("storyId") });
    // Access is checked before the file is read into memory a second time.
    const { user } = await requireProjectMember(projectId);
    const file = form.get("file");
    if (!(file instanceof File)) return fail("Datoteka je prazna");
    const added = await attachmentsService.add(projectId, storyId, user, {
      name: file.name,
      data: Buffer.from(await file.arrayBuffer()),
    });
    if (added.ok) revalidateBoard(projectId);
    return added;
  });
  return Response.json(result, { status: result.ok ? 200 : 400 });
}
