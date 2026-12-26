/** Daily cleanup inside the app, so a self-hosted install needs no external cron. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || !process.env.DATABASE_URL) return;
  const { eventsService } = await import("@/application/events.service");
  const cleanup = () =>
    eventsService.applyRetention().catch((err) => console.error("Čišćenje aktivnosti nije uspelo:", err));
  setTimeout(cleanup, 60_000).unref();
  setInterval(cleanup, 24 * 60 * 60 * 1000).unref();
}
