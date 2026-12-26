"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Button, Field, FormError, Input } from "@/components/ui/controls";
import { translateError } from "@/i18n/errors";
import { useI18n } from "@/i18n/I18nProvider";
import { loginAction, registerAction } from "@/lib/actions/auth.actions";

/** Sign-in and sign-up share the layout, error handling and invitation hand-off. */
export function AuthForm({ mode, inviteToken, next, signupOpen }: {
  mode: "login" | "register";
  inviteToken?: string;
  /** Where to go after signing in. */
  next?: string;
  signupOpen: boolean;
}) {
  const { dict, locale } = useI18n();
  const t = dict.auth;
  const register = mode === "register";
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const canSignUp = signupOpen || Boolean(inviteToken);
  const invite = inviteToken ? `?invite=${encodeURIComponent(inviteToken)}` : "";

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setError(null);
    setLoading(true);
    const result = register
      ? await registerAction(data, inviteToken)
      : await loginAction(data, inviteToken ? `/join/${inviteToken}` : next);
    // A successful action redirects and returns nothing.
    if (result && !result.ok) {
      setError(translateError(result.error, locale));
      setLoading(false);
    }
  };

  if (register && !canSignUp) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold tracking-tight">{t.registerTitle}</h1>
        <p className="text-sm text-mute">{t.signupClosed}</p>
        <Link href="/login" className="text-sm font-semibold underline">{t.loginButton}</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="mb-2">
        <h1 className="text-3xl font-semibold tracking-tight">{register ? t.registerTitle : t.loginTitle}</h1>
        <p className="mt-2 text-sm text-mute">{register ? t.registerSubtitle : t.loginSubtitle}</p>
      </div>
      <FormError message={error} />
      {register && (
        <div className="grid grid-cols-2 gap-3">
          <Field label={t.firstName}>
            <Input name="firstName" icon="user" autoComplete="given-name" required maxLength={100} />
          </Field>
          <Field label={t.lastName}>
            <Input name="lastName" icon="user" autoComplete="family-name" required maxLength={100} />
          </Field>
        </div>
      )}
      <Field label={t.email}>
        <Input name="email" type="email" icon="mail" autoComplete="email" required />
      </Field>
      <Field label={t.password} hint={register ? t.passwordHint : undefined}>
        <Input
          name="password"
          type="password"
          icon="lock"
          autoComplete={register ? "new-password" : "current-password"}
          minLength={register ? 8 : undefined}
          required
        />
      </Field>
      <Button type="submit" variant="primary" size="lg" icon={register ? "userPlus" : "login"} loading={loading}>
        {register ? t.registerButton : t.loginButton}
      </Button>
      <p className="text-center text-sm text-mute">
        {register ? t.haveAccount : canSignUp ? t.noAccount : null}{" "}
        {register ? (
          <Link href={`/login${invite}`} className="font-semibold text-ink underline">{t.loginButton}</Link>
        ) : canSignUp ? (
          <Link href={`/register${invite}`} className="font-semibold text-ink underline">{t.registerButton}</Link>
        ) : null}
      </p>
    </form>
  );
}
