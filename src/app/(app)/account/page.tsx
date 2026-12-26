import { AccountView } from "@/features/account/AccountView";
import { requirePageSession } from "@/lib/guards";

export default async function AccountPage() {
  const { profile } = await requirePageSession();
  return <AccountView profile={profile} />;
}
