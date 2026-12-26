import { useEffect, useState } from "react";

const POLL_MS = 45_000;

/** The unread counter, re-read on every page change and now and then while the tab is visible. */
export function useUnread(initial: number, pathname: string): number {
  const [unread, setUnread] = useState(initial);
  const [seen, setSeen] = useState(initial);
  if (seen !== initial) {
    setSeen(initial);
    setUnread(initial);
  }
  useEffect(() => {
    const check = () => {
      if (document.visibilityState !== "visible") return;
      void fetch("/api/notifications/unread", { cache: "no-store" })
        .then((response) => (response.ok ? (response.json() as Promise<{ unread: number }>) : null))
        .then((body) => body && setUnread(body.unread), () => {});
    };
    check();
    const timer = window.setInterval(check, POLL_MS);
    return () => window.clearInterval(timer);
  }, [pathname]);
  return unread;
}
