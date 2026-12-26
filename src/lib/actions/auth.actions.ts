"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { APIError } from "better-auth/api";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/domain/validation/user.schema";
import { fullName } from "@/domain/types";
import { invitesService } from "@/application/invites.service";
import { usersService } from "@/application/users.service";
import { auth, signupAllowed } from "@/lib/auth";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { passesBotCheck } from "@/lib/bot-check";
import { allowResetRequest, clearLoginFailures, clientIp, isLoginThrottled, recordLoginFailure } from "@/lib/login-throttle";
import { mailEnabled } from "@/lib/mail";

/** A path on this application only, so a crafted link cannot send users elsewhere. */
function safeNext(next: unknown): string {
  return typeof next === "string" && /^\/(?![\/\\])/.test(next) ? next : "/";
}

const BOT_CHECK_FAILED = "Provera protiv botova nije uspela. Pokušajte ponovo.";

function altchaField(input: unknown): unknown {
  return (input as { altcha?: unknown } | null)?.altcha;
}

export async function loginAction(input: unknown, next?: unknown): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  if (!(await passesBotCheck(altchaField(input)))) return fail(BOT_CHECK_FAILED);
  const { email, password } = parsed.data;
  const requestHeaders = await headers();
  const ip = clientIp(requestHeaders);
  if (isLoginThrottled(email, ip)) {
    return fail("Previše neuspelih pokušaja prijave. Pokušajte ponovo za 15 minuta.");
  }
  try {
    await auth.api.signInEmail({ body: { email, password }, headers: requestHeaders });
  } catch (err) {
    if (!(err instanceof APIError)) throw err;
    recordLoginFailure(email, ip);
    return fail("Pogrešna email adresa ili lozinka");
  }
  clearLoginFailures(email);
  redirect(safeNext(next));
}

export async function registerAction(input: unknown, inviteToken?: unknown): Promise<ActionResult> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  if (!(await passesBotCheck(altchaField(input)))) return fail(BOT_CHECK_FAILED);
  const invite = typeof inviteToken === "string" ? await invitesService.findUsable(inviteToken) : null;
  if (!invite && !signupAllowed()) return fail("Registracija je moguća samo uz pozivni link");
  if (await usersService.getByEmail(parsed.data.email)) {
    return fail("Nalog sa ovom email adresom već postoji");
  }
  const { firstName, lastName, email, password } = parsed.data;
  try {
    await auth.api.signUpEmail({
      body: { name: fullName(parsed.data), firstName, lastName, email, password },
      headers: await headers(),
    });
  } catch (err) {
    if (!(err instanceof APIError)) throw err;
    return fail("Registracija nije uspela");
  }
  redirect(invite ? `/join/${inviteToken as string}` : "/");
}

export async function logoutAction(): Promise<void> {
  await auth.api.signOut({ headers: await headers() });
  redirect("/login");
}

/** The answer is the same whether or not an account has the address. */
export async function requestPasswordResetAction(input: unknown): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  if (!mailEnabled()) return fail("Slanje emaila nije podešeno na ovom serveru");
  if (!(await passesBotCheck(altchaField(input)))) return fail(BOT_CHECK_FAILED);
  const requestHeaders = await headers();
  if (allowResetRequest(parsed.data.email, clientIp(requestHeaders))) {
    await auth.api.requestPasswordReset({ body: { email: parsed.data.email }, headers: requestHeaders });
  }
  return ok(undefined);
}

export async function resetPasswordAction(input: unknown): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  try {
    await auth.api.resetPassword({ body: { token: parsed.data.token, newPassword: parsed.data.password } });
  } catch (err) {
    if (!(err instanceof APIError)) throw err;
    return fail("Link za promenu lozinke nije važeći ili je istekao");
  }
  redirect("/login?reset=1");
}
