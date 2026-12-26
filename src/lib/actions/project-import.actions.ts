"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { projectImportService } from "@/application/project-import.service";
import {
  projectImportRelationshipError,
  projectImportSchema,
} from "@/domain/validation/project-import.schema";
import { requirePageSession, requireUser } from "@/lib/guards";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { runAction } from "./helpers";

const sourceProjectIdSchema = z.string().uuid();
const MAX_IMPORT_JSON_BYTES = 9 * 1024 * 1024;

export async function checkProjectImportDuplicateAction(
  sourceProjectIdInput: unknown,
): Promise<ActionResult<{ importedAt: string | null } | null>> {
  return runAction(async () => {
    const user = await requireUser();
    const sourceProjectId = sourceProjectIdSchema.safeParse(sourceProjectIdInput);
    if (!sourceProjectId.success) return fail("ID izvornog projekta nije ispravan.");
    return ok(await projectImportService.findExistingImport(sourceProjectId.data, user.id));
  });
}

export async function importProjectAction(
  input: unknown,
  confirmDuplicateInput: unknown,
): Promise<ActionResult<Awaited<ReturnType<typeof projectImportService.import>>>> {
  return runAction(async () => {
    const { profile, user } = await requirePageSession();
    const parsed = projectImportSchema.safeParse(input);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return fail(`${issue.path.join(".")}: ${issue.message}`);
    }
    if (new TextEncoder().encode(JSON.stringify(parsed.data)).byteLength > MAX_IMPORT_JSON_BYTES) {
      return fail("JSON datoteka prelazi ograničenje od 9 MB.");
    }

    const relationshipError = projectImportRelationshipError(parsed.data);
    if (relationshipError) return fail(relationshipError);

    const confirmDuplicate = z.boolean().safeParse(confirmDuplicateInput);
    if (!confirmDuplicate.success) return fail("Potvrda ponovnog uvoza nije ispravna.");
    const result = await projectImportService.import(
      parsed.data,
      { id: user.id, email: profile.email },
      confirmDuplicate.data,
    );
    if (result.status === "imported") revalidatePath("/");
    return ok(result);
  });
}
