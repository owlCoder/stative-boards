import { EventEmitter } from "node:events";

/**
 * Tells open browser tabs that a project changed. In-process is enough for one
 * application container; several instances would need Postgres LISTEN/NOTIFY.
 */
const store = globalThis as typeof globalThis & { projectEvents?: EventEmitter };
const emitter = (store.projectEvents ??= new EventEmitter().setMaxListeners(0));

export const publishChange = (projectId: string) => void emitter.emit(projectId);

export function subscribeToChanges(projectId: string, listener: () => void): () => void {
  emitter.on(projectId, listener);
  return () => void emitter.off(projectId, listener);
}
