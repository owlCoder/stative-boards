import { revalidatePath } from "next/cache";
import { publishChange } from "@/lib/live";

/** Refreshes the server-rendered project pages and notifies other viewers. */
export function revalidateBoard(projectId: string): void {
  revalidatePath(`/projects/${projectId}/board`);
  revalidatePath(`/projects/${projectId}/backlog`);
  revalidatePath(`/projects/${projectId}/sprints`);
  publishChange(projectId);
}
