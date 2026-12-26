"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { APIError } from "better-auth/api";
import { changePasswordSchema, updateProfileSchema } from "@/domain/validation/user.schema";
import { usersService } from "@/application/users.service";
import { auth } from "@/lib/auth";
import { requireUser } from "@/lib/guards";
import { ok, fail, type ActionResult } from "@/lib/action-result";
import { runAction } from "./helpers";

export async function updateMyProfileAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const parsed = updateProfileSchema.safeParse(input);
    if (!parsed.success) return fail(parsed.error.issues[0].message);
    const result = await usersService.updateMyProfile(user.id, parsed.data);
    if (!result.ok) return result;
    revalidatePath("/", "layout");
    return ok(undefined);
  });
}

export async function changeMyPasswordAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    await requireUser();
    const parsed = changePasswordSchema.safeParse(input);
    if (!parsed.success) return fail(parsed.error.issues[0].message);
    try {
      // Signs out every other device that used the old password.
      await auth.api.changePassword({
        body: { ...parsed.data, revokeOtherSessions: true },
        headers: await headers(),
      });
    } catch (err) {
      if (!(err instanceof APIError)) throw err;
      return fail("Trenutna lozinka nije ispravna");
    }
    return ok(undefined);
  });
}
