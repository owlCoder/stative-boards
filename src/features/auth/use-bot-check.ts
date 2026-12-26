"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { solveChallengeWorkers, type Challenge } from "altcha-lib";

export type BotCheckStatus = "working" | "done" | "failed" | "insecure";

interface Solved {
  payload: string;
  expiresAt: number;
}

async function solve(signal: AbortSignal): Promise<Solved> {
  const response = await fetch("/api/altcha", { cache: "no-store", signal });
  if (!response.ok) throw new Error(`challenge: ${response.status}`);
  const challenge = (await response.json()) as Challenge;
  const controller = new AbortController();
  signal.addEventListener("abort", () => controller.abort());
  const solution = await solveChallengeWorkers({
    challenge,
    controller,
    concurrency: Math.min(8, navigator.hardwareConcurrency || 2),
    createWorker: () => new Worker(new URL("./solver.worker.ts", import.meta.url), { type: "module" }),
  });
  if (!solution) throw new Error("challenge: not solved");
  return {
    payload: btoa(JSON.stringify({ challenge, solution })),
    expiresAt: (challenge.parameters.expiresAt ?? 0) * 1000,
  };
}

/**
 * Solves a challenge as soon as the form is on screen, so that submitting it
 * rarely has to wait. A solution works once: call `renew` after every attempt.
 */
export function useBotCheck(enabled: boolean) {
  const [status, setStatus] = useState<BotCheckStatus>("working");
  const pending = useRef<Promise<Solved | null> | null>(null);
  const abort = useRef<AbortController | null>(null);

  const renew = useCallback(() => {
    if (!enabled) return;
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    // Web Crypto, which does the work, exists only in secure contexts.
    if (!window.isSecureContext) {
      setStatus("insecure");
      pending.current = Promise.resolve(null);
      return;
    }
    setStatus("working");
    pending.current = solve(controller.signal).then(
      (solved) => {
        if (!controller.signal.aborted) setStatus("done");
        return solved;
      },
      () => {
        if (!controller.signal.aborted) setStatus("failed");
        return null;
      },
    );
  }, [enabled]);

  useEffect(() => {
    // Starting after the first paint also keeps the state update out of the effect body.
    const timer = window.setTimeout(renew, 0);
    return () => {
      window.clearTimeout(timer);
      abort.current?.abort();
    };
  }, [renew]);

  /** The value to send with the form; empty when there is nothing to send. */
  const solution = useCallback(async () => {
    if (!enabled) return "";
    if (!pending.current) renew();
    let solved = await pending.current;
    if (!solved || (solved.expiresAt && solved.expiresAt - Date.now() < 15_000)) {
      renew();
      solved = await pending.current;
    }
    return solved?.payload ?? "";
  }, [enabled, renew]);

  return { status, renew, solution };
}
