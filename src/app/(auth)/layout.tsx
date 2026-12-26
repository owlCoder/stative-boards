import { AuthScreen } from "@/features/auth/AuthScreen";
import { getDict } from "@/i18n/server";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  return <AuthScreen dict={await getDict()}>{children}</AuthScreen>;
}
