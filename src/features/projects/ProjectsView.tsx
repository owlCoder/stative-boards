"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, EmptyState, Field, FormError, Input } from "@/components/ui/controls";
import { StateGlyph, Tag } from "@/components/ui/display";
import { Dialog } from "@/components/ui/overlay";
import { Icon } from "@/components/ui/icons";
import { projectKeyFromName } from "@/domain/services/project-key";
import type { ProjectDto } from "@/domain/types";
import { Page } from "@/features/shell/PageHeader";
import { fmt } from "@/i18n/config";
import { translateError } from "@/i18n/errors";
import { useI18n } from "@/i18n/I18nProvider";
import { createProjectAction } from "@/lib/actions/projects.actions";
import { ImportDialog } from "./ImportDialog";

function CreateDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { dict, locale } = useI18n();
  const t = dict.projects;
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    const result = await createProjectAction({ name });
    setLoading(false);
    if (!result.ok) return setError(translateError(result.error, locale));
    setName("");
    onClose();
    router.push(`/projects/${result.data.projectId}/board`);
    router.refresh();
  };

  return (
    <Dialog open={open} onClose={onClose} title={t.newProject}>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <FormError message={error} />
        <Field label={t.name} hint={name.trim() ? fmt(t.keyHint, { key: projectKeyFromName(name) }) : undefined}>
          <Input icon="folder" value={name} onChange={(event) => setName(event.target.value)} minLength={3} maxLength={100} required autoFocus />
        </Field>
        <Button type="submit" variant="primary" icon="plus" loading={loading} className="self-end">
          {dict.common.create}
        </Button>
      </form>
    </Dialog>
  );
}

export function ProjectsView({ projects }: { projects: ProjectDto[] }) {
  const { dict } = useI18n();
  const t = dict.projects;
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);
  const actions = (
    <>
      <Button icon="upload" onClick={() => setImporting(true)}>{t.importProject}</Button>
      <Button variant="primary" icon="plus" onClick={() => setCreating(true)}>{t.newProject}</Button>
    </>
  );

  return (
    <Page title={t.title} actions={projects.length > 0 ? actions : undefined}>
      {projects.length === 0 ? (
        <EmptyState icon="folder" title={t.emptyTitle} message={t.emptyMessage}>{actions}</EmptyState>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-[repeat(auto-fill,minmax(280px,1fr))]">
          {projects.map((project) => {
            const total = project.storyCount ?? 0;
            const share = total ? (project.doneCount ?? 0) / total : 0;
            return (
              <li key={project.id}>
                <Link
                  href={`/projects/${project.id}/board`}
                  className="flex h-full flex-col gap-4 rounded-2xl border border-line bg-surf p-4 shadow-card hover:border-mute"
                >
                  <div className="flex items-start gap-3">
                    <StateGlyph fraction={share} size={28} />
                    <div className="min-w-0">
                      <h2 className="truncate text-[15px] font-semibold tracking-tight">{project.name}</h2>
                      <p className="font-mono text-[11.5px] text-mute">
                        {project.key} · {project.doneCount ?? 0}/{total}
                      </p>
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full bg-sunk">
                    <div className="h-full rounded-full bg-progress" style={{ width: `${share * 100}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-mute">
                    <span className="flex items-center gap-1.5"><Icon name="users" size={14} />{fmt(t.members, { count: project.memberCount ?? 1 })}</span>
                    {project.role && <Tag>{dict.roles[project.role]}</Tag>}
                  </div>
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="flex size-full min-h-36 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line text-[13px] font-medium text-mute hover:border-mute hover:text-ink"
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-sunk">
                <Icon name="plus" size={20} />
              </span>
              {t.newProject}
            </button>
          </li>
        </ul>
      )}
      <CreateDialog open={creating} onClose={() => setCreating(false)} />
      <ImportDialog open={importing} onClose={() => setImporting(false)} />
    </Page>
  );
}
