import { redirect } from "next/navigation";
import { AuthForm } from "@/features/auth/AuthForm";
import { signupAllowed } from "@/lib/auth";
import { botCheckEnabled } from "@/lib/bot-check";
import { resolveSession } from "@/lib/guards";
import { mailEnabled } from "@/lib/mail";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ invite?: string; qa?: string; reset?: string }> }) {
  const { invite, qa, reset } = await searchParams;
  const valid = (value?: string) => (value && /^[A-Za-z0-9_-]{32}$/.test(value) ? value : undefined);
  const token = valid(invite);
  const next = valid(qa) && `/qa/${qa}`;
  if (await resolveSession()) redirect(token ? `/join/${token}` : next || "/");
  return (
    <AuthForm
      mode="login"
      inviteToken={token}
      next={next}
      signupOpen={signupAllowed()}
      botCheck={botCheckEnabled()}
      resetAvailable={mailEnabled()}
      passwordChanged={reset === "1"}
    />
  );
}
