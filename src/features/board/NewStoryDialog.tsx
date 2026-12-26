"use client";

import { type FormEvent } from "react";
import { Button, Field, Input, Textarea } from "@/components/ui/controls";
import { Dialog } from "@/components/ui/overlay";
import { useAction } from "@/components/ui/use-action";
import { useI18n } from "@/i18n/I18nProvider";
import { createStoryAction } from "@/lib/actions/board.actions";

/** `columnId` puts the story on the board; without it the story goes to the backlog. */
export function NewStoryDialog({ projectId, open, columnId, title, onClose }: {
  projectId: string;
  open: boolean;
  columnId: string | null;
  title: string;
  onClose: () => void;
}) {
  const { dict } = useI18n();
  const { run, pending } = useAction();
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    if (await run(() => createStoryAction(projectId, data, columnId, null))) onClose();
  };
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <Field label={dict.story.title}>
          <Input name="title" required maxLength={255} autoFocus />
        </Field>
        <Field label={dict.story.description}>
          <Textarea name="description" rows={4} maxLength={5000} />
        </Field>
        <Button type="submit" variant="primary" icon="plus" loading={pending} className="self-end">
          {dict.common.create}
        </Button>
      </form>
    </Dialog>
  );
}
