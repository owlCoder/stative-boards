"use client";

import { useCallback, useEffect, useState, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import { IconButton, Spinner } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/overlay";
import { useAction } from "@/components/ui/use-action";
import { MAX_ATTACHMENT_BYTES, type AttachmentDto } from "@/domain/types";
import { fmt, INTL_LOCALES } from "@/i18n/config";
import { translateError } from "@/i18n/errors";
import { useI18n } from "@/i18n/I18nProvider";
import type { ActionResult } from "@/lib/action-result";
import { deleteAttachmentAction, getAttachmentsAction } from "@/lib/actions/attachment.actions";

export function Attachments({ projectId, storyId, count, currentUserId, canEdit, canManage }: {
  projectId: string;
  storyId: string;
  /** Changes when anyone adds or removes a file, which reloads the list. */
  count: number;
  currentUserId: string;
  canEdit: boolean;
  canManage: boolean;
}) {
  const { dict, locale } = useI18n();
  const t = dict.attachments;
  const router = useRouter();
  const showToast = useToast();
  const { run } = useAction();
  const [files, setFiles] = useState<AttachmentDto[]>([]);
  const [uploading, setUploading] = useState<string | null>(null);
  const [over, setOver] = useState(false);

  const load = useCallback(async () => {
    const result = await getAttachmentsAction(projectId, storyId);
    if (result.ok) setFiles(result.data);
  }, [projectId, storyId]);
  useEffect(() => {
    void getAttachmentsAction(projectId, storyId).then((result) => result.ok && setFiles(result.data));
  }, [projectId, storyId, count]);

  const size = (bytes: number) => {
    const units = bytes >= 1024 * 1024 ? { value: bytes / 1024 / 1024, unit: "MB" } : { value: Math.max(1, bytes / 1024), unit: "kB" };
    return `${units.value.toLocaleString(INTL_LOCALES[locale], { maximumFractionDigits: 1 })} ${units.unit}`;
  };

  const upload = async (list: File[]) => {
    for (const file of list) {
      if (file.size > MAX_ATTACHMENT_BYTES) {
        showToast(translateError("Datoteka je veća od 10 MB", locale), false);
        continue;
      }
      setUploading(file.name);
      const body = new FormData();
      body.set("projectId", projectId);
      body.set("storyId", storyId);
      body.set("file", file);
      const result = await fetch("/api/attachments", { method: "POST", body })
        .then((response) => response.json() as Promise<ActionResult>)
        .catch(() => null);
      if (!result?.ok) showToast(result ? translateError(result.error, locale) : dict.common.networkError, false);
    }
    setUploading(null);
    await load();
    router.refresh();
  };
  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    void upload(Array.from(event.dataTransfer.files));
  };

  return (
    <div className="flex flex-col gap-2">
      {files.length > 0 && (
        <ul className="flex flex-col gap-2">
          {files.map((file) => {
            const href = `/api/attachments/${file.id}`;
            const image = file.mimeType.startsWith("image/");
            return (
              <li key={file.id} className="flex min-w-0 items-center gap-2.5 rounded-xl border border-line bg-surf p-2">
                <a
                  href={href}
                  target={image ? "_blank" : undefined}
                  rel="noreferrer"
                  aria-label={file.fileName}
                  className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-sunk text-mute"
                >
                  {image ? (
                    // Private and already small; the image optimiser cannot fetch it without the session.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={href} alt="" loading="lazy" className="size-full object-cover" />
                  ) : (
                    <Icon name="file" size={19} />
                  )}
                </a>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium" data-tip={file.fileName}>{file.fileName}</p>
                  <p className="truncate text-xs text-mute">{size(file.size)} · {file.uploaderName}</p>
                </div>
                <a
                  href={`${href}?download=1`}
                  aria-label={`${t.download}: ${file.fileName}`}
                  data-tip={t.download}
                  className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-mute hover:bg-sunk hover:text-ink"
                >
                  <Icon name="download" />
                </a>
                {canEdit && (canManage || file.uploaderId === currentUserId) && (
                  <IconButton
                    icon="trash"
                    label={`${dict.common.delete}: ${file.fileName}`}
                    onClick={async () => {
                      await run(() => deleteAttachmentAction(projectId, file.id));
                      await load();
                    }}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
      {canEdit ? (
        <label
          onDragOver={(event) => {
            event.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={drop}
          className={`flex cursor-pointer items-center gap-3 rounded-xl border border-dashed px-3 py-3 focus-within:border-ink hover:border-mute hover:bg-sunk/50 ${over ? "border-ink bg-sunk" : "border-line"}`}
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-sunk text-mute">
            {uploading ? <Spinner size={17} /> : <Icon name="upload" />}
          </span>
          <span className="min-w-0" aria-live="polite">
            <span className="block truncate text-sm font-medium">{uploading ? fmt(t.uploading, { name: uploading }) : t.add}</span>
            <span className="block text-xs text-mute">{t.limit}</span>
          </span>
          <input
            type="file"
            multiple
            aria-label={t.add}
            disabled={uploading !== null}
            onChange={(event) => {
              void upload(Array.from(event.target.files ?? []));
              event.target.value = "";
            }}
            className="sr-only"
          />
        </label>
      ) : (
        files.length === 0 && <p className="text-sm text-mute">{t.none}</p>
      )}
    </div>
  );
}
