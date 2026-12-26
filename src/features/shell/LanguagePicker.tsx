"use client";

import { useRouter } from "next/navigation";
import { Segmented } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icons";
import { LOCALE_COOKIE, LOCALE_SHORT, LOCALES, type Locale } from "@/i18n/config";
import { useI18n } from "@/i18n/I18nProvider";

export function LanguagePicker({ className }: { className?: string }) {
  const router = useRouter();
  const { locale, dict } = useI18n();
  const select = (value: Locale) => {
    document.cookie = `${LOCALE_COOKIE}=${value}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  };
  return (
    <span className={`flex items-center gap-2 ${className ?? ""}`}>
      <Icon name="globe" className="text-mute" />
      <Segmented
        label={dict.common.language}
        value={locale}
        onChange={select}
        options={LOCALES.map((value) => ({ value, label: LOCALE_SHORT[value] }))}
      />
    </span>
  );
}
