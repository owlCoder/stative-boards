"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, ButtonLink, Card, Field, IconButton, Input } from "@/components/ui/controls";
import { CopyLink } from "@/components/ui/copy-link";
import { Avatar, Tag } from "@/components/ui/display";
import { Icon, type IconName } from "@/components/ui/icons";
import { ConfirmDialog, useToast } from "@/components/ui/overlay";
import { Select } from "@/components/ui/select";
import { useAction } from "@/components/ui/use-action";
import { PROJECT_ROLES, type ProjectRole } from "@/domain/services/project-roles";
import { fullName, type BoardColumnDto, type LabelDto, type ProjectDto, type ProjectMemberDto } from "@/domain/types";
import { fmt } from "@/i18n/config";
import { translateError } from "@/i18n/errors";
import { useI18n } from "@/i18n/I18nProvider";
import { createColumnAction, deleteColumnAction, renameColumnAction, setColumnDoneAction, setColumnWipLimitAction } from "@/lib/actions/board.actions";
import { getProjectExportDataAction } from "@/lib/actions/project-export.actions";
import {
  addProjectMemberAction,
  clearProjectRepoAction,
  createInviteAction,
  disablePublicLinkAction,
  enablePublicLinkAction,
  removeProjectMemberAction,
  revokeInvitesAction,
  setMemberCapacityAction,
  setMemberRoleAction,
  setProjectRepoAction,
  softDeleteProjectAction,
} from "@/lib/actions/projects.actions";
import { LabelSettings } from "@/features/labels/LabelSettings";
import { downloadProjectExport, type ProjectExportFormat } from "./board/export/project-export";

interface SettingsViewProps {
  project: ProjectDto;
  members: ProjectMemberDto[];
  columns: BoardColumnDto[];
  labels: LabelDto[];
  currentUserId: string;
  canManage: boolean;
}

const ROLE_ICONS: Record<ProjectRole, IconName> = { admin: "sliders", member: "user", viewer: "search" };

function RoleSelect({ value, onChange, label, disabled }: {
  value: ProjectRole;
  onChange: (role: ProjectRole) => void;
  label: string;
  disabled?: boolean;
}) {
  const { dict } = useI18n();
  return (
    <Select
      label={label}
      value={value}
      disabled={disabled}
      onChange={onChange}
      className="w-44"
      options={PROJECT_ROLES.map((role) => ({ value: role, label: dict.roles[role], icon: <Icon name={ROLE_ICONS[role]} size={15} className="text-mute" /> }))}
    />
  );
}

function People({ project, members, currentUserId, canManage }: SettingsViewProps) {
  const router = useRouter();
  const { dict, locale } = useI18n();
  const t = dict.settings;
  const showToast = useToast();
  const { run, pending } = useAction();
  const [removing, setRemoving] = useState<ProjectMemberDto | null>(null);
  const [role, setRole] = useState<ProjectRole>("member");
  const [inviteRole, setInviteRole] = useState<ProjectRole>("member");
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);

  const add = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const email = String(new FormData(form).get("email"));
    if (await run(() => addProjectMemberAction(project.id, email, role), dict.common.saved)) form.reset();
  };
  const invite = async () => {
    const result = await createInviteAction(project.id, inviteRole);
    if (result.ok) setInviteUrl(`${window.location.origin}/join/${result.data.token}`);
    else showToast(translateError(result.error, locale), false);
  };
  const remove = async () => {
    if (!removing) return;
    const self = removing.userId === currentUserId;
    const done = await run(() => removeProjectMemberAction(project.id, removing.userId));
    setRemoving(null);
    if (done && self) router.push("/");
  };

  return (
    <Card icon="users" title={t.people} description={t.peopleHint}>
      <ul className="divide-y divide-line">
        {members.map((member) => (
          <li key={member.userId} className="flex flex-wrap items-center gap-3 py-2.5">
            <Avatar name={fullName(member)} size={32} />
            <div className="min-w-44 flex-1">
              <p className="truncate text-sm font-medium">{fullName(member)}</p>
              <p className="truncate text-xs text-mute">{member.email}</p>
            </div>
            {canManage ? (
              <>
                <label className="flex items-center gap-2 text-xs text-mute">
                  {t.weekly}
                  <Input
                    key={member.weeklyCapacityHours}
                    type="number"
                    inputMode="numeric"
                    suffix="h"
                    min={0}
                    max={168}
                    defaultValue={member.weeklyCapacityHours ?? ""}
                    className="w-20"
                    onBlur={(event) => {
                      const hours = event.target.value === "" ? null : Number(event.target.value);
                      if (hours !== member.weeklyCapacityHours) {
                        void run(() => setMemberCapacityAction(project.id, member.userId, hours), dict.common.saved);
                      }
                    }}
                  />
                </label>
                <RoleSelect
                  label={`${t.role}: ${fullName(member)}`}
                  value={member.role}
                  disabled={pending}
                  onChange={(next) => void run(() => setMemberRoleAction(project.id, member.userId, next), dict.common.saved)}
                />
              </>
            ) : (
              <Tag>{dict.roles[member.role]}</Tag>
            )}
            {member.userId === currentUserId ? (
              <Button size="sm" variant="ghost" icon="logout" onClick={() => setRemoving(member)}>{t.leave}</Button>
            ) : canManage ? (
              <IconButton icon="x" label={`${dict.common.remove}: ${fullName(member)}`} onClick={() => setRemoving(member)} />
            ) : null}
          </li>
        ))}
      </ul>

      {canManage && (
        <div className="mt-4 grid gap-5 border-t border-line pt-4">
          <form onSubmit={add} className="flex flex-wrap items-end gap-2">
            <Field label={t.addByEmail} className="min-w-56 flex-1">
              <Input name="email" type="email" icon="mail" required />
            </Field>
            <RoleSelect label={t.role} value={role} onChange={setRole} />
            <Button type="submit" icon="userPlus" className="h-10" loading={pending}>{dict.common.add}</Button>
          </form>
          <div className="flex flex-col gap-2">
            <p className="text-[13px] font-medium">{t.invite}</p>
            <div className="flex flex-wrap gap-2">
              <RoleSelect label={t.role} value={inviteRole} onChange={setInviteRole} />
              <Button icon="link" className="h-10" onClick={() => void invite()}>{t.createInvite}</Button>
              <Button
                variant="ghost"
                icon="ban"
                className="h-10"
                onClick={async () => {
                  if (await run(() => revokeInvitesAction(project.id), t.invitesRevoked)) setInviteUrl(null);
                }}
              >
                {t.revokeInvites}
              </Button>
            </div>
            {inviteUrl && <CopyLink url={inviteUrl} />}
            <p className="text-xs text-mute">{t.inviteHint} {dict.roles[`${inviteRole}Hint`]}.</p>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={removing !== null}
        danger
        title={removing?.userId === currentUserId ? t.leave : t.removeTitle}
        message={fmt(t.removeMessage, { name: removing ? fullName(removing) : "" })}
        confirmLabel={removing?.userId === currentUserId ? t.leave : dict.common.remove}
        loading={pending}
        onCancel={() => setRemoving(null)}
        onConfirm={() => void remove()}
      />
    </Card>
  );
}

function Columns({ project, columns }: SettingsViewProps) {
  const { dict } = useI18n();
  const t = dict.settings;
  const { run, pending } = useAction();
  const [removing, setRemoving] = useState<BoardColumnDto | null>(null);

  const add = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const name = String(new FormData(form).get("name"));
    if (await run(() => createColumnAction(project.id, { name }))) form.reset();
  };

  return (
    <Card icon="board" title={t.columns}>
      <ul className="flex flex-col gap-2">
        {columns.map((column) => (
          <li key={column.id} className="flex flex-wrap items-center gap-2">
            <Input
              key={column.name}
              aria-label={t.columnName}
              defaultValue={column.name}
              maxLength={100}
              className="w-auto! min-w-40 flex-1"
              onBlur={(event) => {
                const name = event.target.value.trim();
                if (name && name !== column.name) void run(() => renameColumnAction(project.id, column.id, { name }), dict.common.saved);
              }}
            />
            <label className="flex items-center gap-2 text-xs text-mute">
              {t.wipLimit}
              <Input
                key={column.wipLimit}
                type="number"
                inputMode="numeric"
                min={1}
                max={99}
                defaultValue={column.wipLimit ?? ""}
                className="w-16!"
                onBlur={(event) => {
                  const limit = event.target.value === "" ? null : Number(event.target.value);
                  if (limit !== column.wipLimit) void run(() => setColumnWipLimitAction(project.id, column.id, limit), dict.common.saved);
                }}
              />
            </label>
            <button
              type="button"
              aria-pressed={column.isDone}
              disabled={pending}
              onClick={() => !column.isDone && void run(() => setColumnDoneAction(project.id, column.id, true), dict.common.saved)}
              className={`flex h-10 items-center gap-2 rounded-[10px] border px-3 text-xs font-medium ${column.isDone ? "border-lime bg-lime text-[#101112]" : "border-line text-mute hover:bg-sunk"}`}
            >
              <Icon name="flag" size={16} />
              {t.doneColumn}
            </button>
            <IconButton icon="trash" label={`${dict.common.delete}: ${column.name}`} disabled={columns.length === 1} onClick={() => setRemoving(column)} />
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="mt-3 flex gap-2 border-t border-line pt-3">
        <Input name="name" aria-label={t.newColumn} placeholder={t.newColumn} required maxLength={100} />
        <Button type="submit" icon="plus" className="h-10" loading={pending}>{dict.common.add}</Button>
      </form>
      <ConfirmDialog
        open={removing !== null}
        danger
        title={t.removeColumnTitle}
        message={fmt(t.removeColumnMessage, { name: removing?.name ?? "" })}
        confirmLabel={dict.common.delete}
        loading={pending}
        onCancel={() => setRemoving(null)}
        onConfirm={async () => {
          if (removing) await run(() => deleteColumnAction(project.id, removing.id));
          setRemoving(null);
        }}
      />
    </Card>
  );
}

function Links({ project }: SettingsViewProps) {
  const { dict } = useI18n();
  const t = dict.settings;
  const { run, pending } = useAction();
  // Settings render on the server first, so the origin is filled in after mount.
  const [origin, setOrigin] = useState("");

  return (
    <>
      <Card icon="globe" title={t.publicLink} description={t.publicLinkHint}>
        <div ref={() => setOrigin(window.location.origin)} className="flex flex-col gap-2">
          {project.publicToken && <CopyLink url={`${origin}/board/${project.publicToken}`} />}
          <div className="flex gap-2">
            <Button icon={project.publicToken ? "refresh" : "link"} loading={pending} onClick={() => void run(() => enablePublicLinkAction(project.id))}>
              {project.publicToken ? t.renewLink : t.enableLink}
            </Button>
            {project.publicToken && (
              <Button variant="ghost" icon="ban" onClick={() => void run(() => disablePublicLinkAction(project.id))}>{t.disableLink}</Button>
            )}
          </div>
        </div>
      </Card>
      <Card icon="code" title={t.repo} description={t.repoHint}>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const url = String(new FormData(event.currentTarget).get("url")).trim();
            void run(() => (url ? setProjectRepoAction(project.id, url) : clearProjectRepoAction(project.id)), dict.common.saved);
          }}
          className="flex gap-2"
        >
          <Input key={project.repoUrl} name="url" type="url" icon="link" aria-label={t.repo} defaultValue={project.repoUrl ?? ""} className="flex-1" />
          <Button type="submit" icon="check" className="h-10" loading={pending}>{dict.common.save}</Button>
        </form>
      </Card>
    </>
  );
}

function ExportAndDelete({ project }: SettingsViewProps) {
  const router = useRouter();
  const { dict, locale } = useI18n();
  const t = dict.settings;
  const showToast = useToast();
  const { run, pending } = useAction();
  const [exporting, setExporting] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const download = async (format: ProjectExportFormat) => {
    setExporting(true);
    const result = await getProjectExportDataAction(project.id);
    if (result.ok) downloadProjectExport(result.data, format);
    else showToast(translateError(result.error, locale), false);
    setExporting(false);
  };

  return (
    <>
      <Card icon="download" title={t.export} description={t.exportHint}>
        <div className="flex flex-wrap gap-2">
          <Button icon="file" disabled={exporting} onClick={() => void download("json")}>{t.exportJson}</Button>
          <Button icon="table" disabled={exporting} onClick={() => void download("csv")}>{t.exportCsv}</Button>
          <ButtonLink href={`/reports/projects/${project.id}`} prefetch={false} icon="report">{t.exportReport}</ButtonLink>
        </div>
      </Card>
      <Card icon="alert" title={t.danger} description={t.dangerHint}>
        <Button variant="danger" icon="trash" onClick={() => setConfirming(true)}>{t.moveToTrash}</Button>
      </Card>
      <ConfirmDialog
        open={confirming}
        danger
        title={t.danger}
        message={t.dangerHint}
        confirmLabel={t.moveToTrash}
        loading={pending}
        onCancel={() => setConfirming(false)}
        onConfirm={async () => {
          if (await run(() => softDeleteProjectAction(project.id))) router.push("/");
          setConfirming(false);
        }}
      />
    </>
  );
}

export function SettingsView(props: SettingsViewProps) {
  if (!props.canManage) {
    return (
      <div className="max-w-3xl px-4 py-2 sm:px-5">
        <People {...props} />
      </div>
    );
  }
  return (
    <div className="grid items-start gap-4 px-4 py-2 sm:px-5 2xl:gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-4">
        <People {...props} />
        <Columns {...props} />
        <LabelSettings projectId={props.project.id} labels={props.labels} />
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <Links {...props} />
        <ExportAndDelete {...props} />
      </div>
    </div>
  );
}
