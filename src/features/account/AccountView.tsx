"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { Button, ButtonLink, Card, Field, Input, Segmented } from "@/components/ui/controls";
import { useAction } from "@/components/ui/use-action";
import type { UserDto } from "@/domain/types";
import { LanguagePicker } from "@/features/shell/LanguagePicker";
import { Page } from "@/features/shell/PageHeader";
import { useI18n } from "@/i18n/I18nProvider";
import { logoutAction } from "@/lib/actions/auth.actions";
import { changeMyPasswordAction, updateMyProfileAction } from "@/lib/actions/profile.actions";
import { THEME_KEY } from "@/lib/preferences";

type Theme = "light" | "dark" | "system";
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const readTheme = (): Theme => (localStorage.getItem(THEME_KEY) as Theme | null) ?? "system";

function setTheme(theme: Theme) {
  if (theme === "system") localStorage.removeItem(THEME_KEY);
  else localStorage.setItem(THEME_KEY, theme);
  const dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  listeners.forEach((listener) => listener());
}

export function AccountView({ profile }: { profile: UserDto }) {
  const { dict } = useI18n();
  const t = dict.account;
  const theme = useSyncExternalStore(subscribe, readTheme, () => "system" as const);
  const saving = useAction();
  const changing = useAction();
  const [passwordForm, setPasswordForm] = useState(0);

  const saveProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    void saving.run(() => updateMyProfileAction(data), dict.common.saved);
  };
  const changePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    if (await changing.run(() => changeMyPasswordAction(data), t.passwordChanged)) setPasswordForm((n) => n + 1);
  };

  return (
    <Page title={t.title}>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <Card icon="user" title={t.profile}>
          <form onSubmit={saveProfile} className="grid gap-3 sm:grid-cols-2">
            <Field label={dict.auth.firstName}>
              <Input name="firstName" defaultValue={profile.firstName} required maxLength={100} />
            </Field>
            <Field label={dict.auth.lastName}>
              <Input name="lastName" defaultValue={profile.lastName} required maxLength={100} />
            </Field>
            <Field label={dict.auth.email} className="sm:col-span-2">
              <Input name="email" type="email" icon="mail" defaultValue={profile.email} required />
            </Field>
            <Button type="submit" variant="primary" icon="check" loading={saving.pending} className="justify-self-start">
              {dict.common.save}
            </Button>
          </form>
        </Card>
        <Card icon="lock" title={t.password}>
          <form key={passwordForm} onSubmit={changePassword} className="grid gap-3 sm:grid-cols-2">
            <Field label={t.currentPassword}>
              <Input name="currentPassword" type="password" icon="lock" autoComplete="current-password" required />
            </Field>
            <Field label={t.newPassword} hint={dict.auth.passwordHint}>
              <Input name="newPassword" type="password" icon="key" autoComplete="new-password" minLength={8} required />
            </Field>
            <Button type="submit" icon="check" loading={changing.pending} className="justify-self-start self-end sm:col-span-2">
              {dict.common.save}
            </Button>
          </form>
        </Card>
        <Card icon="sun" title={t.appearance} className="xl:col-span-2">
          <div className="flex flex-wrap items-center gap-3">
            <Segmented
              label={t.appearance}
              value={theme}
              onChange={setTheme}
              options={[
                { value: "system", label: t.system, icon: "monitor" },
                { value: "light", label: t.light, icon: "sun" },
                { value: "dark", label: t.dark, icon: "moon" },
              ]}
            />
            <LanguagePicker />
          </div>
        </Card>
        <div className="flex flex-wrap gap-2 md:hidden">
          <ButtonLink href="/about" icon="info">{dict.nav.about}</ButtonLink>
          <ButtonLink href="/trash" icon="trash">{dict.nav.trash}</ButtonLink>
          <form action={logoutAction}>
            <Button type="submit" icon="logout">{dict.nav.logout}</Button>
          </form>
        </div>
      </div>
    </Page>
  );
}
