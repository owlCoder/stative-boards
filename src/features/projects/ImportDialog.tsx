"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, FileDrop, FormError } from "@/components/ui/controls";
import { Dialog } from "@/components/ui/overlay";
import {
  projectImportRelationshipError,
  projectImportSchema,
  type ProjectImportData,
} from "@/domain/validation/project-import.schema";
import { fmt } from "@/i18n/config";
import { translateError } from "@/i18n/errors";
import { useI18n } from "@/i18n/I18nProvider";
import { checkProjectImportDuplicateAction, importProjectAction } from "@/lib/actions/project-import.actions";

const MAX_FILE_BYTES = 9 * 1024 * 1024;

export function ImportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { dict, locale } = useI18n();
  const t = dict.importing;
  const [data, setData] = useState<ProjectImportData | null>(null);
  const [duplicate, setDuplicate] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const close = () => {
    setData(null);
    setDuplicate(false);
    setError(null);
    onClose();
  };

  const read = async (file: File | undefined) => {
    setData(null);
    setDuplicate(false);
    setError(null);
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".json")) return setError(t.onlyJson);
    if (file.size > MAX_FILE_BYTES) return setError(t.tooLarge);
    let json: unknown;
    try {
      json = JSON.parse(await file.text());
    } catch {
      return setError(t.badJson);
    }
    const parsed = projectImportSchema.safeParse(json);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return setError(`${issue.path.join(".")}: ${translateError(issue.message, locale)}`);
    }
    const relationshipError = projectImportRelationshipError(parsed.data);
    if (relationshipError) return setError(translateError(relationshipError, locale));
    const previous = await checkProjectImportDuplicateAction(parsed.data.project.id);
    if (!previous.ok) return setError(translateError(previous.error, locale));
    setDuplicate(previous.data !== null);
    setData(parsed.data);
  };

  const submit = async () => {
    if (!data) return;
    setLoading(true);
    setError(null);
    const result = await importProjectAction(data, duplicate);
    setLoading(false);
    if (!result.ok) return setError(translateError(result.error, locale));
    if (result.data.status === "confirmation-required") return setDuplicate(true);
    close();
    router.push(`/projects/${result.data.projectId}/board`);
    router.refresh();
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      title={t.title}
      footer={
        <div className="flex justify-end">
          <Button variant="primary" icon="upload" disabled={!data} loading={loading} onClick={() => void submit()}>
            {t.submit}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        <FormError message={error} />
        <Field group label={t.file} hint={t.description}>
          <FileDrop label={t.file} accept=".json,application/json" onFile={(file) => void read(file)} />
        </Field>
        {data && (
          <>
            <p className="text-sm">
              {fmt(t.summary, {
                name: data.project.name,
                stories: data.stories.length,
                sprints: data.sprints.length,
                comments: data.comments.length,
              })}
            </p>
            <p className="text-[13px] text-mute">{t.identities}</p>
            {duplicate && <p className="rounded-[10px] bg-orabg px-3 py-2 text-[13px] text-ora">{t.duplicate}</p>}
          </>
        )}
      </div>
    </Dialog>
  );
}
