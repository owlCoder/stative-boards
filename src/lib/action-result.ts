export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };

export const ok = <T>(data: T): ActionResult<T> => ({ ok: true, data });
export const fail = <T = never>(error: string): ActionResult<T> => ({ ok: false, error });
export const isOk = <T>(result: ActionResult<T>): result is { ok: true; data: T } => result.ok;
