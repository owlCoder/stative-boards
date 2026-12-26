"use client";

import { Button, EmptyState } from "@/components/ui/controls";
import { useI18n } from "@/i18n/I18nProvider";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const { dict } = useI18n();
  return (
    <div className="p-6">
      <EmptyState icon="alert" title={dict.common.unexpected}>
        <Button icon="refresh" onClick={reset}>{dict.common.retry}</Button>
      </EmptyState>
    </div>
  );
}
