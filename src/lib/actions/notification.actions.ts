"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { notificationsService } from "@/application/notifications.service";
import { ok, type ActionResult } from "@/lib/action-result";
import { requireUser } from "@/lib/guards";
import { runAction } from "./helpers";

export async function markNotificationReadAction(id: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    await notificationsService.markRead(user.id, z.string().min(1).parse(id));
    revalidatePath("/notifications");
    return ok(undefined);
  });
}

export async function markAllNotificationsReadAction(): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    await notificationsService.markAllRead(user.id);
    revalidatePath("/notifications");
    return ok(undefined);
  });
}
