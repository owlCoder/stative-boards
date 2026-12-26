"use client";

import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Button, Field, IconButton, Input, Textarea } from "@/components/ui/controls";
import { DatePicker } from "@/components/ui/date";
import { Avatar, Mono, Priority, StateGlyph } from "@/components/ui/display";
import { Icon } from "@/components/ui/icons";
import { ConfirmDialog, SidePanel } from "@/components/ui/overlay";
import { Select } from "@/components/ui/select";
import { useAction } from "@/components/ui/use-action";
import { columnFraction } from "@/domain/services/story-state";
import { BUG_STATUSES, fullName, type BoardColumnDto, type CommentDto, type LabelDto, type ProjectMemberDto, type SprintDto, type StoryDto, type StoryTaskDto } from "@/domain/types";
import { fmt } from "@/i18n/config";
import { useI18n } from "@/i18n/I18nProvider";
import { setBugStatusAction } from "@/lib/actions/qa.actions";
import {
  addCommentAction,
  addStoryTaskAction,
  deleteCommentAction,
  deleteStoryAction,
  deleteStoryTaskAction,
  getCommentsAction,
  getStoryTasksAction,
  moveStoryAction,
  setStoryTaskDoneAction,
  updateStoryFullAction,
} from "@/lib/actions/board.actions";
import { LabelPicker } from "@/features/labels/LabelPicker";
import { Attachments } from "./Attachments";

export interface BoardContext {
  projectId: string;
  columns: BoardColumnDto[];
  members: ProjectMemberDto[];
  sprints: SprintDto[];
  labels: LabelDto[];
  currentUserId: string;
  canEdit: boolean;
  canManage: boolean;
}

interface TaskPanelProps extends BoardContext {
  story: StoryDto | null;
  onClose: () => void;
}

export function TaskPanel({ story, onClose, ...context }: TaskPanelProps) {
  const { dict } = useI18n();
  return (
    <SidePanel
      wide
      open={story !== null}
      onClose={onClose}
      title={story?.key ?? ""}
      heading={<Mono>{story?.key}{story?.sprintName ? ` · ${story.sprintName}` : ` · ${dict.nav.backlog}`}</Mono>}
    >
      {/* Keyed so that drafts never carry over between stories. */}
      {story && <TaskDetails key={story.id} story={story} onClose={onClose} {...context} />}
    </SidePanel>
  );
}

function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="border-t border-line pt-4">
      <header className="mb-2 flex items-center justify-between">
        <h3 className="text-[13px] font-semibold">{title}</h3>
        {aside}
      </header>
      {children}
    </section>
  );
}

function TaskDetails({ story, onClose, projectId, columns, members, sprints, labels, currentUserId, canEdit, canManage }: TaskPanelProps & { story: StoryDto }) {
  const { dict } = useI18n();
  const t = dict.story;
  const { run, pending } = useAction();
  const [steps, setSteps] = useState<StoryTaskDto[]>([]);
  const [comments, setComments] = useState<CommentDto[] | null>(null);
  const [deleting, setDeleting] = useState(false);
  const activeSprint = sprints.find((sprint) => sprint.status === "active");
  const onBoard = Boolean(activeSprint && story.sprintId === activeSprint.id);

  const loadSteps = useCallback(async () => {
    const result = await getStoryTasksAction(projectId, story.id);
    if (result.ok) setSteps(result.data);
  }, [projectId, story.id]);
  const loadComments = useCallback(async () => {
    const result = await getCommentsAction(projectId, story.id);
    if (result.ok) setComments(result.data);
  }, [projectId, story.id]);

  // The counts change when anyone edits the checklist or comments, which reloads the lists.
  useEffect(() => {
    void getStoryTasksAction(projectId, story.id).then((result) => result.ok && setSteps(result.data));
  }, [projectId, story.id, story.taskCount, story.tasksDone]);
  useEffect(() => {
    void getCommentsAction(projectId, story.id).then((result) => result.ok && setComments(result.data));
  }, [projectId, story.id, story.commentCount]);

  const save = (patch: Partial<StoryDto>) => {
    const next = { ...story, ...patch };
    void run(
      () =>
        updateStoryFullAction(projectId, story.id, {
          title: next.title,
          description: next.description ?? "",
          assigneeId: next.assigneeId,
          estimatedHours: next.estimatedHours,
          sprintId: next.sprintId,
          columnId: next.columnId,
          priority: next.priority,
          dueDate: next.dueDate,
        }),
      dict.common.saved,
    );
  };

  const changeSprint = (sprintId: string | null) => {
    // Only the active sprint is on the board, so other sprints have no column.
    save({ sprintId, columnId: sprintId && sprintId === activeSprint?.id ? (story.columnId ?? columns[0]?.id ?? null) : null });
  };

  const submitStep = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const title = String(new FormData(form).get("title"));
    if (await run(() => addStoryTaskAction(projectId, story.id, { title }))) {
      form.reset();
      await loadSteps();
    }
  };
  const submitComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const body = String(new FormData(form).get("body"));
    if (await run(() => addCommentAction(projectId, { storyId: story.id, body }))) {
      form.reset();
      await loadComments();
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {canEdit ? (
        <Input
          key={story.title}
          aria-label={t.title}
          defaultValue={story.title}
          maxLength={255}
          className="h-auto! border-transparent! px-1! py-1 text-2xl! font-semibold tracking-tight hover:border-line!"
          onBlur={(event) => {
            const title = event.target.value.trim();
            if (title && title !== story.title) save({ title });
          }}
        />
      ) : (
        <h2 className="text-2xl font-semibold tracking-tight">{story.title}</h2>
      )}

      <div role="group" aria-label={t.state} className="flex gap-0.5 overflow-x-auto rounded-xl bg-sunk p-1">
        {columns.map((column) => {
          const current = onBoard && story.columnId === column.id;
          return (
            <button
              key={column.id}
              type="button"
              aria-pressed={current}
              disabled={!canEdit || !activeSprint || pending}
              onClick={() => !current && void run(() => moveStoryAction(projectId, { storyId: story.id, toColumnId: column.id, toIndex: 100_000 }))}
              className={`flex h-9 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-[9px] px-3 text-[13px] disabled:cursor-default ${current ? "bg-lime font-semibold text-[#101112]" : "font-medium text-mute enabled:hover:text-ink"}`}
            >
              <StateGlyph fraction={current && column.isDone ? 0.99 : columnFraction(column.id, columns)} size={15} />
              {column.name}
            </button>
          );
        })}
      </div>

      <div className="grid gap-x-6 gap-y-4 sm:grid-cols-[minmax(0,1fr)_200px]">
        <div className="flex min-w-0 flex-col gap-4">
          {canEdit ? (
            <Textarea
              key={story.description}
              aria-label={t.description}
              placeholder={t.description}
              defaultValue={story.description ?? ""}
              rows={4}
              maxLength={5000}
              onBlur={(event) => {
                const description = event.target.value.trim();
                if (description !== (story.description ?? "")) save({ description });
              }}
            />
          ) : (
            <p className="text-sm leading-relaxed whitespace-pre-wrap text-mute">{story.description || t.noDescription}</p>
          )}

          <Section title={t.checklist} aside={<Mono>{fmt(t.stepsDone, { done: story.tasksDone, total: story.taskCount })}</Mono>}>
            <ul className="flex flex-col">
              {steps.map((step) => (
                <li key={step.id} className="group flex items-center gap-2.5 rounded-lg py-1.5">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={step.done}
                    aria-label={step.title}
                    disabled={!canEdit || pending}
                    onClick={async () => {
                      await run(() => setStoryTaskDoneAction(projectId, step.id, !step.done));
                      await loadSteps();
                    }}
                    className="flex"
                  >
                    <StateGlyph fraction={step.done ? 1 : 0} size={18} />
                  </button>
                  <span className={`min-w-0 flex-1 text-sm ${step.done ? "text-mute" : ""}`}>{step.title}</span>
                  {canEdit && (
                    <IconButton
                      icon="x"
                      label={`${dict.common.delete}: ${step.title}`}
                      onClick={async () => {
                        await run(() => deleteStoryTaskAction(projectId, step.id));
                        await loadSteps();
                      }}
                    />
                  )}
                </li>
              ))}
            </ul>
            {canEdit && (
              <form onSubmit={submitStep} className="mt-1 flex gap-2">
                <Input name="title" aria-label={t.newStep} placeholder={t.newStep} required maxLength={255} />
                <Button type="submit" icon="plus">{dict.common.add}</Button>
              </form>
            )}
          </Section>

          <Section title={dict.attachments.title} aside={story.attachmentCount > 0 && <Mono>{story.attachmentCount}</Mono>}>
            <Attachments
              projectId={projectId}
              storyId={story.id}
              count={story.attachmentCount}
              currentUserId={currentUserId}
              canEdit={canEdit}
              canManage={canManage}
            />
          </Section>

          <Section title={t.comments}>
            {comments?.length === 0 && <p className="text-sm text-mute">{t.noComments}</p>}
            <ul className="flex flex-col gap-3">
              {comments?.map((comment) => (
                <li key={comment.id} className="flex gap-2.5">
                  <Avatar name={comment.authorName || "?"} size={26} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] leading-6">
                      <strong className="font-semibold">{comment.authorName}</strong> <span className="text-mute">· {comment.createdAt}</span>
                    </p>
                    <p className="mt-1 rounded-xl rounded-tl-sm bg-sunk px-3 py-2 text-[13.5px] leading-normal whitespace-pre-wrap break-words">{comment.body}</p>
                  </div>
                  {(canManage || comment.authorId === currentUserId) && (
                    <IconButton
                      icon="trash"
                      label={dict.common.delete}
                      onClick={async () => {
                        await run(() => deleteCommentAction(projectId, comment.id));
                        await loadComments();
                      }}
                    />
                  )}
                </li>
              ))}
            </ul>
            <form onSubmit={submitComment} className="mt-3 flex items-end gap-2">
              <Textarea name="body" aria-label={t.newComment} placeholder={t.newComment} rows={2} required maxLength={2000} />
              <Button type="submit" variant="primary" icon="send">{t.send}</Button>
            </form>
          </Section>
        </div>

        <div className="flex flex-col gap-3 sm:border-l sm:border-line sm:pl-5">
          {story.type === "bug" && (
            <Field group label={dict.testing.verdict} hint={fmt(dict.testing.severityLine, { severity: t[story.severity ?? "medium"] })}>
              <Select
                label={dict.testing.verdict}
                value={story.bugStatus ?? "open"}
                disabled={!canEdit}
                onChange={(status) => void run(() => setBugStatusAction(projectId, story.id, status), dict.common.saved)}
                options={BUG_STATUSES.map((status) => ({ value: status, label: dict.testing.statuses[status], icon: <Icon name="bug" className="text-mute" /> }))}
              />
            </Field>
          )}
          <Field group label={t.assignee}>
            <Select
              label={t.assignee}
              value={story.assigneeId ?? ""}
              disabled={!canEdit}
              onChange={(assigneeId) => save({ assigneeId: assigneeId || null })}
              options={[
                { value: "", label: t.unassigned, icon: <Icon name="user" className="text-mute" /> },
                ...members.map((member) => ({ value: member.userId, label: fullName(member), icon: <Avatar name={fullName(member)} size={20} /> })),
              ]}
            />
          </Field>
          {(canEdit || story.labels.length > 0) && (
            <Field group label={dict.labels.title}>
              <LabelPicker projectId={projectId} storyId={story.id} labels={labels} selected={story.labels} disabled={!canEdit} />
            </Field>
          )}
          <Field group label={t.priority}>
            <Select
              label={t.priority}
              value={story.priority}
              disabled={!canEdit}
              onChange={(priority) => save({ priority })}
              options={(["low", "medium", "high"] as const).map((level) => ({ value: level, label: t[level], icon: <Priority level={level} label="" /> }))}
            />
          </Field>
          <Field label={t.estimate}>
            <Input
              key={story.estimatedHours}
              type="number"
              inputMode="numeric"
              icon="clock"
              suffix="h"
              min={0}
              max={999}
              disabled={!canEdit}
              defaultValue={story.estimatedHours ?? ""}
              onBlur={(event) => {
                const hours = event.target.value === "" ? null : Number(event.target.value);
                if (hours !== story.estimatedHours) save({ estimatedHours: hours });
              }}
            />
          </Field>
          <Field group label={t.dueDate}>
            <DatePicker label={t.dueDate} clearable disabled={!canEdit} value={story.dueDate} onChange={(dueDate) => save({ dueDate })} />
          </Field>
          <Field group label={t.sprint}>
            <Select
              label={t.sprint}
              value={story.sprintId ?? ""}
              disabled={!canEdit}
              onChange={(sprintId) => changeSprint(sprintId || null)}
              options={[
                { value: "", label: t.noSprint, icon: <Icon name="list" className="text-mute" /> },
                ...sprints
                  .filter((sprint) => sprint.status !== "completed" || sprint.id === story.sprintId)
                  .map((sprint) => ({ value: sprint.id, label: sprint.name, icon: <Icon name="sprint" className="text-mute" /> })),
              ]}
            />
          </Field>
          <p className="text-xs leading-relaxed text-mute">
            {t.author}: {story.authorName}
            <br />
            {t.created}: {story.createdAt}
          </p>
          {canEdit && (
            <Button variant="danger" size="sm" icon="trash" onClick={() => setDeleting(true)}>{dict.common.delete}</Button>
          )}
        </div>
      </div>
      <ConfirmDialog
        open={deleting}
        danger
        title={t.deleteTitle}
        message={fmt(t.deleteMessage, { key: story.key })}
        confirmLabel={dict.common.delete}
        loading={pending}
        onCancel={() => setDeleting(false)}
        onConfirm={async () => {
          if (await run(() => deleteStoryAction(projectId, story.id))) onClose();
        }}
      />
    </div>
  );
}
