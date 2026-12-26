"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Field, FormError, Input } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icons";
import { translateError } from "@/i18n/errors";
import { useI18n } from "@/i18n/I18nProvider";
import { requestPasswordResetAction } from "@/lib/actions/auth.actions";
import { BotCheck } from "./BotCheck";
import { SubmitButton } from "./SubmitButton";
import { useBotCheck } from "./use-bot-check";

export function ForgotForm({ available, botCheck }: { available: boolean; botCheck: boolean }) {
  const { dict, locale } = useI18n();
  const t = dict.auth;
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const check = useBotCheck(botCheck && available);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setError(null);
    setLoading(true);
    data.altcha = await check.solution();
    const result = await requestPasswordResetAction(data);
    setLoading(false);
    if (result.ok) return setSent(true);
    setError(translateError(result.error, locale));
    check.renew();
  };

  const back = (
    <Link href="/login" className="flex items-center justify-center gap-1.5 text-sm font-semibold underline">
      <Icon name="back" size={16} />
      {t.backToLogin}
    </Link>
  );

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="mb-2">
        <h1 className="text-3xl font-semibold tracking-tight">{t.forgotTitle}</h1>
        <p className="mt-2 text-sm text-mute">{available ? t.forgotSubtitle : t.forgotUnavailable}</p>
      </div>
      {sent ? (
        <p role="status" className="flex items-start gap-2.5 rounded-xl border border-line bg-surf px-3 py-3 text-sm leading-relaxed">
          <Icon name="mail" className="mt-0.5" />
          {t.forgotSent}
        </p>
      ) : available && (
        <>
          <FormError message={error} />
          <Field label={t.email}>
            <Input name="email" type="email" icon="mail" autoComplete="email" required />
          </Field>
          {botCheck && <BotCheck status={check.status} onRetry={check.renew} />}
          <SubmitButton icon="send" loading={loading}>{t.forgotButton}</SubmitButton>
        </>
      )}
      {back}
    </form>
  );
}
