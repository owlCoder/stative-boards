"use client";

import { useState, type FormEvent } from "react";
import { dayIso, getSelectedLabel } from "@/components/ui/calendar-utils";
import { Button, Card, EmptyState, Field, IconButton, Input, Segmented, Textarea } from "@/components/ui/controls";
import { CopyLink } from "@/components/ui/copy-link";
import { DatePicker } from "@/components/ui/date";
import { Mono, Priority, Tag } from "@/components/ui/display";
import { Icon } from "@/components/ui/icons";
import { ConfirmDialog, Dialog, useToast } from "@/components/ui/overlay";
import { useAction } from "@/components/ui/use-action";
import { BUG_STATUSES, type BugStatus, type QaAssignmentDto, type QaSessionDto, type QaStatus, type StoryPriority } from "@/domain/types";
import { fmt, INTL_LOCALES } from "@/i18n/config";
import { translateError } from "@/i18n/errors";
import { useI18n } from "@/i18n/I18nProvider";
import { createQaSessionAction, deleteQaSessionAction, renewQaLinkAction, reportBugAction, setQaStatusAction } from "@/lib/actions/qa.actions";

const STATUS_TONE = { pending: "violet", active: "lime", closed: "neutral" } as const;
const BUG_TONE: Record<BugStatus, "neutral" | "violet" | "orange" | "lime"> = { open: "violet", confirmed: "orange", not_a_bug: "neutral", resolved: "lime" };

const isoFromToday = (offset: number) => {
  const day = new Date();
  day.setDate(day.getDate() + offset);
  return dayIso(day.getFullYear(), day.getMonth(), day.getDate());
};

function Meta({ status, deadline }: { status: QaStatus; deadline: string }) {
  const { dict, locale } = useI18n();
  return (
    <>
      <Tag tone={STATUS_TONE[status]}>{dict.testing.sessionStatuses[status]}</Tag>
      <span className="flex items-center gap-1.5 text-xs text-mute">
        <Icon name="calendar" size={15} />
        {fmt(dict.testing.until, { date: getSelectedLabel(INTL_LOCALES[locale], deadline) })}
      </span>
    </>
  );
}

/** Sessions this project opened, so that another project tests it. */
function Sessions({ projectId, sessions, canManage }: { projectId: string; sessions: QaSessionDto[]; canManage: boolean }) {
  const { dict, locale } = useI18n();
  const t = dict.testing;
  const showToast = useToast();
  const { run, pending } = useAction();
  const [creating, setCreating] = useState(false);
  const [deadline, setDeadline] = useState("");
  const [link, setLink] = useState<{ sessionId: string | null; url: string } | null>(null);
  const [deleting, setDeleting] = useState<QaSessionDto | null>(null);

  const show = (token: string, sessionId: string | null) => setLink({ sessionId, url: `${window.location.origin}/qa/${token}` });
  const fail = (error: string) => showToast(translateError(error, locale), false);

  const create = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name"));
    const result = await createQaSessionAction(projectId, { name, deadline });
    if (!result.ok) return fail(result.error);
    setCreating(false);
    show(result.data.token, null);
  };
  const renew = async (sessionId: string) => {
    const result = await renewQaLinkAction(projectId, sessionId);
    if (!result.ok) return fail(result.error);
    show(result.data.token, sessionId);
  };

  return (
    <Card
      icon="bug"
      title={t.sessions}
      description={t.sessionsHint}
    >
      {link && (
        <div className="mb-4 rounded-xl bg-sunk p-3">
          <CopyLink url={link.url} />
          <p className="mt-2 text-xs text-mute">{t.linkHint}</p>
        </div>
      )}
      {sessions.length === 0 && <p className="text-[13px] text-mute">{t.noSessions}</p>}
      <ul className="divide-y divide-line">
        {sessions.map((session) => (
          <li key={session.id} className="flex flex-col gap-2 py-3 first:pt-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-sm font-semibold">{session.name}</h3>
              <Meta status={session.status} deadline={session.deadline} />
              <span className="ml-auto text-xs text-mute">{session.testerName ? fmt(t.testedBy, { project: session.testerName }) : t.waiting}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {BUG_STATUSES.map((status) => (
                <span key={status} className="flex items-center gap-1.5 rounded-lg bg-sunk px-2 py-1 text-xs">
                  {t.statuses[status]}
                  <strong className="font-mono">{session.bugs[status]}</strong>
                </span>
              ))}
              {canManage && (
                <span className="ml-auto flex items-center gap-1">
                  {session.status === "pending" && (
                    <Button size="sm" icon="link" onClick={() => void renew(session.id)}>{t.newLink}</Button>
                  )}
                  {session.status === "active" && (
                    <Button size="sm" icon="ban" disabled={pending} onClick={() => void run(() => setQaStatusAction(projectId, session.id, "closed"))}>{t.close}</Button>
                  )}
                  {session.status === "closed" && (
                    <Button size="sm" icon="refresh" disabled={pending} onClick={() => void run(() => setQaStatusAction(projectId, session.id, "active"))}>{t.reopen}</Button>
                  )}
                  <IconButton icon="trash" label={`${t.deleteTitle}: ${session.name}`} onClick={() => setDeleting(session)} />
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
      {canManage && (
        <Button
          variant="primary"
          icon="plus"
          className="mt-3"
          onClick={() => {
            setDeadline(isoFromToday(7));
            setCreating(true);
          }}
        >
          {t.newSession}
        </Button>
      )}
      <Dialog open={creating} onClose={() => setCreating(false)} title={t.newSession}>
        <form onSubmit={create} className="flex flex-col gap-3">
          <Field label={t.sessionName}>
            <Input name="name" icon="bug" required maxLength={100} autoFocus />
          </Field>
          <Field group label={t.deadline}>
            <DatePicker label={t.deadline} value={deadline} onChange={(day) => day && setDeadline(day)} />
          </Field>
          <Button type="submit" variant="primary" icon="plus" className="self-end">{dict.common.create}</Button>
        </form>
      </Dialog>
      <ConfirmDialog
        open={deleting !== null}
        danger
        title={t.deleteTitle}
        message={fmt(t.deleteMessage, { name: deleting?.name ?? "" })}
        confirmLabel={dict.common.delete}
        loading={pending}
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting) await run(() => deleteQaSessionAction(projectId, deleting.id));
          setDeleting(null);
          setLink(null);
        }}
      />
    </Card>
  );
}

/** Sessions this project accepted: report bugs and follow what happens to them. */
function Assignments({ projectId, assignments, canEdit, today }: {
  projectId: string;
  assignments: QaAssignmentDto[];
  canEdit: boolean;
  today: string;
}) {
  const { dict } = useI18n();
  const t = dict.testing;
  const { run, pending } = useAction();
  const [reporting, setReporting] = useState<QaAssignmentDto | null>(null);
  const [severity, setSeverity] = useState<StoryPriority>("medium");

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = { ...Object.fromEntries(new FormData(event.currentTarget)), severity };
    if (reporting && (await run(() => reportBugAction(projectId, reporting.id, data), t.reported))) setReporting(null);
  };

  return (
    <Card icon="search" title={t.assignments} description={t.assignmentsHint}>
      {assignments.length === 0 && <EmptyState icon="bug" title={t.noAssignmentsTitle} message={t.noAssignments} />}
      <ul className="flex flex-col gap-4">
        {assignments.map((assignment) => (
          <li key={assignment.id} className="rounded-xl border border-line p-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-sm font-semibold">{assignment.testedName}</h3>
              <span className="text-xs text-mute">{assignment.name}</span>
              <Meta status={assignment.status} deadline={assignment.deadline} />
              {canEdit && assignment.status === "active" && today <= assignment.deadline && (
                <Button
                  size="sm"
                  variant="primary"
                  icon="bug"
                  className="ml-auto"
                  onClick={() => {
                    setSeverity("medium");
                    setReporting(assignment);
                  }}
                >
                  {t.report}
                </Button>
              )}
            </div>
            {assignment.reports.length === 0 ? (
              <p className="mt-2 text-xs text-mute">{t.noReports}</p>
            ) : (
              <ul className="mt-2 divide-y divide-line">
                {assignment.reports.map((report) => (
                  <li key={report.id} className="flex items-center gap-2.5 py-2">
                    <Priority level={report.severity} label={`${t.severity}: ${dict.story[report.severity]}`} />
                    <Mono>{report.key}</Mono>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px]">{report.title}</span>
                      <span className="block text-xs text-mute">{report.authorName} · {report.createdAt}</span>
                    </span>
                    <Tag tone={BUG_TONE[report.status]}>{t.statuses[report.status]}</Tag>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
      <Dialog open={reporting !== null} onClose={() => setReporting(null)} title={`${t.report}: ${reporting?.testedName ?? ""}`}>
        <form onSubmit={send} className="flex flex-col gap-3">
          <Field label={dict.story.title}>
            <Input name="title" required maxLength={255} autoFocus />
          </Field>
          <Field label={t.steps} hint={t.stepsHint}>
            <Textarea name="description" rows={4} required maxLength={5000} />
          </Field>
          <Field group label={t.severity}>
            <Segmented
              label={t.severity}
              value={severity}
              onChange={setSeverity}
              options={(["low", "medium", "high"] as const).map((level) => ({
                value: level,
                label: (
                  <>
                    <Priority level={level} label="" />
                    {dict.story[level]}
                  </>
                ),
              }))}
            />
          </Field>
          <Button type="submit" variant="primary" icon="send" loading={pending} className="self-end">{t.send}</Button>
        </form>
      </Dialog>
    </Card>
  );
}

export function TestingView(props: {
  projectId: string;
  sessions: QaSessionDto[];
  assignments: QaAssignmentDto[];
  canManage: boolean;
  canEdit: boolean;
  today: string;
}) {
  return (
    <div className="grid items-start gap-4 px-4 py-2 sm:px-5 xl:grid-cols-2">
      <Sessions projectId={props.projectId} sessions={props.sessions} canManage={props.canManage} />
      <Assignments projectId={props.projectId} assignments={props.assignments} canEdit={props.canEdit} today={props.today} />
    </div>
  );
}
