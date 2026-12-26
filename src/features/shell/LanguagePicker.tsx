"use client";

import { useRouter } from "next/navigation";
import { Select } from "@/components/ui/select";
import { LOCALE_COOKIE, LOCALE_NAMES, LOCALE_SCRIPTS, LOCALE_SHORT, LOCALES, type Locale } from "@/i18n/config";
import { useI18n } from "@/i18n/I18nProvider";

export function LanguagePicker({ className }: { className?: string }) {
  const router = useRouter();
  const { locale, dict } = useI18n();
  const select = (value: Locale) => {
    document.cookie = `${LOCALE_COOKIE}=${value}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  };
  return (
    <Select
      label={dict.common.language}
      value={locale}
      onChange={select}
      className={className ?? "w-36 sm:w-44"}
      options={LOCALES.map((value) => ({
        value,
        label: LOCALE_NAMES[value],
        hint: LOCALE_SCRIPTS[value],
        icon: (
          <span className="grid h-5 w-7 shrink-0 place-items-center rounded-md bg-[#101112] text-[10px] font-bold tracking-wide text-[#c6ff3d]">
            {LOCALE_SHORT[value]}
          </span>
        ),
      }))}
    />
  );
}
