"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Re-reads the page when someone else changes the project. */
export function LiveRefresh({ projectId }: { projectId: string }) {
  const router = useRouter();
  useEffect(() => {
    const source = new EventSource(`/api/projects/${projectId}/events`);
    let timer: number | undefined;
    source.onmessage = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => router.refresh(), 250);
    };
    return () => {
      window.clearTimeout(timer);
      source.close();
    };
  }, [projectId, router]);
  return null;
}
