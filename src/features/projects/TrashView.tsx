"use client";

import { useState } from "react";
import { Button, EmptyState } from "@/components/ui/controls";
import { ConfirmDialog } from "@/components/ui/overlay";
import { useAction } from "@/components/ui/use-action";
import type { ProjectDto } from "@/domain/types";
import { Page } from "@/features/shell/PageHeader";
import { fmt, INTL_LOCALES } from "@/i18n/config";
import { useI18n } from "@/i18n/I18nProvider";
import { permanentDeleteProjectAction, restoreProjectAction } from "@/lib/actions/projects.actions";

export function TrashView({ projects }: { projects: ProjectDto[] }) {
  const { dict, locale } = useI18n();
  const t = dict.trash;
  const { run, pending } = useAction();
  const [deleting, setDeleting] = useState<ProjectDto | null>(null);
  return (
    <Page title={t.title}>
      {projects.length === 0 ? (
        <EmptyState icon="trash" title={t.emptyTitle} />
      ) : (
        <ul className="grid gap-2 xl:grid-cols-2">
          {projects.map((project) => (
            <li key={project.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surf px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{project.name}</p>
                <p className="font-mono text-[11.5px] text-mute">
                  {project.deletedAt && new Date(project.deletedAt).toLocaleDateString(INTL_LOCALES[locale])}
                </p>
              </div>
              <Button size="sm" icon="refresh" disabled={pending} onClick={() => void run(() => restoreProjectAction(project.id))}>
                {dict.common.restore}
              </Button>
              <Button size="sm" variant="danger" icon="trash" disabled={pending} onClick={() => setDeleting(project)}>
                {t.deleteForever}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={deleting !== null}
        danger
        title={t.deleteForever}
        message={fmt(t.deleteMessage, { name: deleting?.name ?? "" })}
        confirmLabel={t.deleteForever}
        loading={pending}
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting) await run(() => permanentDeleteProjectAction(deleting.id));
          setDeleting(null);
        }}
      />
    </Page>
  );
}
