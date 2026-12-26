"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Field, FormError, Input } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icons";
import { translateError } from "@/i18n/errors";
import { useI18n } from "@/i18n/I18nProvider";
import { resetPasswordAction } from "@/lib/actions/auth.actions";
import { SubmitButton } from "./SubmitButton";

export function ResetForm({ token }: { token: string }) {
  const { dict, locale } = useI18n();
  const t = dict.auth;
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password"));
    setError(null);
    setLoading(true);
    const result = await resetPasswordAction({ token, password });
    // A successful action redirects and returns nothing.
    if (result && !result.ok) {
      setError(translateError(result.error, locale));
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="mb-2">
        <h1 className="text-3xl font-semibold tracking-tight">{t.resetTitle}</h1>
        <p className="mt-2 text-sm text-mute">{t.resetSubtitle}</p>
      </div>
      <FormError message={error} />
      <Field label={t.newPassword} hint={t.passwordHint}>
        <Input name="password" type="password" icon="lock" autoComplete="new-password" minLength={8} maxLength={128} required />
      </Field>
      <SubmitButton icon="check" loading={loading}>{t.resetButton}</SubmitButton>
      <Link href="/forgot" className="flex items-center justify-center gap-1.5 text-sm font-semibold underline">
        <Icon name="refresh" size={16} />
        {t.newLink}
      </Link>
    </form>
  );
}
