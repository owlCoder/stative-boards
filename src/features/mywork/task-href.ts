/** A task opens on the board while it is in a sprint, otherwise in the backlog. */
export function taskHref(task: { id: string; projectId: string; columnId: string | null; sprintId: string | null }): string {
  return `/projects/${task.projectId}/${task.columnId && task.sprintId ? "board" : "backlog"}?task=${task.id}`;
}
