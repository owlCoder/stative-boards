"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/i18n/I18nProvider";
import { translateError } from "@/i18n/errors";
import type { ActionResult } from "@/lib/action-result";
import { useToast } from "./overlay";

/** Runs a server action, reports a failure and refreshes the page data on success. */
export function useAction() {
  const router = useRouter();
  const showToast = useToast();
  const { dict, locale } = useI18n();
  const [pending, setPending] = useState(false);

  const run = useCallback(
    async (action: () => Promise<ActionResult<unknown>>, success?: string): Promise<boolean> => {
      setPending(true);
      try {
        const result = await action();
        if (!result.ok) {
          showToast(translateError(result.error, locale), false);
          return false;
        }
        if (success) showToast(success, true);
        router.refresh();
        return true;
      } catch {
        showToast(dict.common.networkError, false);
        return false;
      } finally {
        setPending(false);
      }
    },
    [router, showToast, dict, locale],
  );

  return { run, pending };
}
