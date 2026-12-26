"use client";

import { Icon, type IconName } from "@/components/ui/icons";
import { Spinner } from "@/components/ui/controls";
import { useI18n } from "@/i18n/I18nProvider";
import type { BotCheckStatus } from "./use-bot-check";

const ICON: Record<Exclude<BotCheckStatus, "working">, IconName> = {
  done: "check",
  failed: "refresh",
  insecure: "alert",
};

/** The state of the proof of work, in place of a "I'm not a robot" checkbox. */
export function BotCheck({ status, onRetry }: { status: BotCheckStatus; onRetry: () => void }) {
  const { dict } = useI18n();
  const t = dict.auth.botCheck;
  return (
    <button
      type="button"
      onClick={onRetry}
      disabled={status !== "failed"}
      data-status={status}
      className="flex w-full items-center gap-3 rounded-xl border border-line bg-surf px-3 py-2.5 text-left enabled:cursor-pointer enabled:hover:border-ink"
    >
      <span
        className={`grid size-8 shrink-0 place-items-center rounded-lg ${
          status === "done" ? "bg-lime text-[#101112]" : "bg-sunk text-mute"
        }`}
      >
        {status === "working" ? <Spinner /> : <Icon name={ICON[status]} size={18} />}
      </span>
      <span className="min-w-0" aria-live="polite">
        <span className="block text-sm font-semibold">{t.title}</span>
        <span className="block text-xs text-mute">{t[status]}</span>
      </span>
    </button>
  );
}
