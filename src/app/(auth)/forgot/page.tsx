import { ForgotForm } from "@/features/auth/ForgotForm";
import { botCheckEnabled } from "@/lib/bot-check";
import { mailEnabled } from "@/lib/mail";

export const dynamic = "force-dynamic";

export default function ForgotPage() {
  return <ForgotForm available={mailEnabled()} botCheck={botCheckEnabled()} />;
}
