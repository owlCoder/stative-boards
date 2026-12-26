import Link from "next/link";
import { invitesService } from "@/application/invites.service";
import { JoinButton } from "@/features/auth/JoinButton";
import { fmt } from "@/i18n/config";
import { getDict } from "@/i18n/server";
import { resolveSession } from "@/lib/guards";

export default async function JoinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [invite, session, dict] = await Promise.all([invitesService.findUsable(token), resolveSession(), getDict()]);
  const t = dict.join;
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-semibold tracking-tight">{t.title}</h1>
      {!invite ? (
        <p className="text-sm text-mute">{t.invalid}</p>
      ) : (
        <>
          <p className="text-sm">{fmt(t.invited, { project: invite.projectName, role: dict.roles[invite.role] })}</p>
          {session ? (
            <JoinButton token={token} />
          ) : (
            <>
              <p className="text-sm text-mute">{t.loginToAccept}</p>
              <div className="flex gap-3 text-sm font-semibold">
                <Link href={`/login?invite=${token}`} className="underline">{dict.auth.loginButton}</Link>
                <Link href={`/register?invite=${token}`} className="underline">{dict.auth.registerButton}</Link>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
