"use server";

import { z } from "zod";
import { boardService } from "@/application/board.service";
import type { SearchHit } from "@/domain/types";
import { requireUser } from "@/lib/guards";
import { ok, type ActionResult } from "@/lib/action-result";
import { runAction } from "./helpers";

const querySchema = z.string().trim().min(2).max(100);

export async function searchTasksAction(query: unknown): Promise<ActionResult<SearchHit[]>> {
  return runAction(async () => {
    const user = await requireUser();
    const parsed = querySchema.safeParse(query);
    return ok(parsed.success ? await boardService.search(user.id, parsed.data) : []);
  });
}
