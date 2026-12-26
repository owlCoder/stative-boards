import { projectsService } from "@/application/projects.service";
import { qaService } from "@/application/qa.service";
import { ButtonLink } from "@/components/ui/controls";
import { getSelectedLabel } from "@/components/ui/calendar-utils";
import { AcceptQa } from "@/features/qa/AcceptQa";
import { fmt, INTL_LOCALES } from "@/i18n/config";
import { getDict, getLocale } from "@/i18n/server";
import { canAdminister } from "@/domain/services/project-roles";
import { resolveSession } from "@/lib/guards";

export default async function QaInvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [invite, session, dict, locale] = await Promise.all([qaService.findPending(token), resolveSession(), getDict(), getLocale()]);
  const t = dict.testing;
  // Any project the person administers, except the one to be tested.
  const own =
    invite && session
      ? (await projectsService.listForUser(session.user.id))
          .filter((project) => project.id !== invite.projectId && project.role && canAdminister(project.role))
          .map(({ id, name }) => ({ id, name }))
      : [];

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-semibold tracking-tight">{t.acceptTitle}</h1>
      {!invite ? (
        <p className="text-sm text-mute">{t.invalid}</p>
      ) : (
        <>
          <p className="text-sm">
            {fmt(t.invited, {
              project: invite.projectName,
              name: invite.name,
              date: fmt(t.until, { date: getSelectedLabel(INTL_LOCALES[locale], invite.deadline) }),
            })}
          </p>
          {!session ? (
            <>
              <p className="text-sm text-mute">{t.loginToAccept}</p>
              <ButtonLink href={`/login?qa=${token}`} variant="primary" size="lg" icon="login">{dict.auth.loginButton}</ButtonLink>
            </>
          ) : own.length === 0 ? (
            <>
              <p className="text-sm text-mute">{t.needAdmin}</p>
              <ButtonLink href="/" size="lg" icon="folder">{dict.nav.projects}</ButtonLink>
            </>
          ) : (
            <AcceptQa token={token} projects={own} />
          )}
        </>
      )}
    </div>
  );
}
