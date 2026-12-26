import { redirect } from "next/navigation";
import { AuthForm } from "@/features/auth/AuthForm";
import { signupAllowed } from "@/lib/auth";
import { botCheckEnabled } from "@/lib/bot-check";
import { resolveSession } from "@/lib/guards";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ invite?: string }> }) {
  const { invite } = await searchParams;
  const token = invite && /^[A-Za-z0-9_-]{32}$/.test(invite) ? invite : undefined;
  if (await resolveSession()) redirect(token ? `/join/${token}` : "/");
  return <AuthForm mode="register" inviteToken={token} signupOpen={signupAllowed()} botCheck={botCheckEnabled()} />;
}
