"use client";

import { useI18n } from "@/i18n/I18nProvider";
import { Button, Input } from "./controls";
import { useToast } from "./overlay";

export function CopyLink({ url }: { url: string }) {
  const { dict } = useI18n();
  const showToast = useToast();
  return (
    <div className="flex gap-2">
      <Input readOnly value={url} onFocus={(event) => event.target.select()} aria-label={url} className="font-mono text-xs!" />
      <Button
        icon="copy"
        className="h-10"
        onClick={() => void navigator.clipboard.writeText(url).then(() => showToast(dict.common.copied, true))}
      >
        {dict.common.copy}
      </Button>
    </div>
  );
}
