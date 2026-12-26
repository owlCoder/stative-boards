"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button, Card, EmptyState, Field, IconButton, Input, Textarea } from "@/components/ui/controls";
import { DatePicker } from "@/components/ui/date";
import { dayIso } from "@/components/ui/calendar-utils";
import { Icon } from "@/components/ui/icons";
import { Mono, StateGlyph, Tag } from "@/components/ui/display";
import { ConfirmDialog, Dialog } from "@/components/ui/overlay";
import { Select } from "@/components/ui/select";
import { useAction } from "@/components/ui/use-action";
import { doneColumnId } from "@/domain/services/board-insights";
import { formatHours, memberLoads, suggestSprintAssignments } from "@/domain/services/sprint-capacity";
import { storyFraction } from "@/domain/services/story-state";
import type { RetroCategory, SprintDto, SprintRetroItemDto, StoryDto } from "@/domain/types";
import { fmt, INTL_LOCALES } from "@/i18n/config";
import { useI18n } from "@/i18n/I18nProvider";
import { assignStorySuggestionAction } from "@/lib/actions/board.actions";
import {
  addSprintRetroItemAction,
  createSprintAction,
  deleteSprintAction,
  deleteSprintRetroItemAction,
  finishSprintAction,
  getSprintRetroAction,
  setSprintStatusAction,
  undoSprintStartAction,
} from "@/lib/actions/sprints.actions";
import { TaskPanel, type BoardContext } from "./TaskPanel";
import { useSelectedStory } from "./useSelectedStory";

function Capacity({ context, sprint, stories }: { context: BoardContext; sprint: SprintDto; stories: StoryDto[] }) {
  const { dict } = useI18n();
  const t = dict.sprints;
  const { run, pending } = useAction();
  const loads = memberLoads(context.members, stories, sprint);
  // Suggestions move only work that is on the board, so only the active sprint has them.
  const suggestions =
    sprint.status === "active" && context.canEdit
      ? suggestSprintAssignments(loads, stories, doneColumnId(context.columns)).suggestions
      : [];

  return (
    <div>
      <h3 className="mb-2 flex items-center gap-2 text-[13px] font-semibold"><Icon name="users" size={15} />{t.capacity}</h3>
      {loads.every((load) => load.sprintCapacityHours === null) ? (
        <p className="text-xs text-mute">{t.capacityMissing}</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {loads.map((load) => (
            <li key={load.userId} className="flex justify-between gap-2 text-[13px]">
              <span className="truncate">{load.name}</span>
              <span className={`font-mono text-xs ${load.overloaded ? "text-ora" : "text-mute"}`}>
                {load.sprintCapacityHours === null
                  ? `${load.assignedHours} h`
                  : fmt(t.capacityLine, { assigned: load.assignedHours, capacity: formatHours(load.sprintCapacityHours) })}
              </span>
            </li>
          ))}
        </ul>
      )}
      {suggestions.length > 0 && (
        <div className="mt-3">
          <p className="mb-1 text-xs font-semibold text-mute">{t.suggestions}</p>
          <ul className="flex flex-col gap-1.5">
            {suggestions.map((suggestion) => {
              const story = stories.find((item) => item.id === suggestion.storyId);
              if (!story?.columnId || !story.sprintId) return null;
              const expected = {
                assigneeId: story.assigneeId,
                estimatedHours: story.estimatedHours,
                sprintId: story.sprintId,
                columnId: story.columnId,
              };
              return (
                <li key={suggestion.storyId} className="flex items-center justify-between gap-2 text-[13px]">
                  <span>{fmt(t.suggestion, { story: suggestion.storyTitle, hours: suggestion.estimatedHours, member: suggestion.memberName })}</span>
                  <Button size="sm" icon="check" disabled={pending} onClick={() => void run(() => assignStorySuggestionAction(context.projectId, story.id, suggestion.userId, expected), dict.common.saved)}>
                    {t.apply}
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

function Retro({ context, sprint }: { context: BoardContext; sprint: SprintDto }) {
  const { dict } = useI18n();
  const t = dict.sprints;
  const { run } = useAction();
  const [items, setItems] = useState<SprintRetroItemDto[]>([]);
  const load = async () => {
    const result = await getSprintRetroAction(context.projectId, sprint.id);
    if (result.ok) setItems(result.data);
  };
  useEffect(() => {
    void getSprintRetroAction(context.projectId, sprint.id).then((result) => result.ok && setItems(result.data));
  }, [context.projectId, sprint.id, sprint.retroCount]);

  const add = async (event: FormEvent<HTMLFormElement>, category: RetroCategory) => {
    event.preventDefault();
    const form = event.currentTarget;
    const body = String(new FormData(form).get("body"));
    if (await run(() => addSprintRetroItemAction(context.projectId, sprint.id, { category, body }))) {
      form.reset();
      await load();
    }
  };

  return (
    <div>
      <h3 className="mb-2 flex items-center gap-2 text-[13px] font-semibold"><Icon name="chat" size={15} />{t.retro}</h3>
      <div className="grid gap-4 2xl:grid-cols-2">
        {(["good", "bad"] as const).map((category) => (
          <div key={category}>
            <p className="mb-1.5 text-xs font-semibold text-mute">{t[category]}</p>
            <ul className="mb-2 flex flex-col gap-1.5">
              {items
                .filter((item) => item.category === category)
                .map((item) => (
                  <li key={item.id} className="flex items-start gap-2 rounded-lg bg-sunk px-3 py-2 text-[13px]">
                    <span className="min-w-0 flex-1 break-words">
                      {item.body}
                      <span className="block text-xs text-mute">{item.authorName}</span>
                    </span>
                    {context.canEdit && (context.canManage || item.authorId === context.currentUserId) && (
                      <IconButton
                        icon="x"
                        label={dict.common.delete}
                        onClick={async () => {
                          await run(() => deleteSprintRetroItemAction(context.projectId, item.id));
                          await load();
                        }}
                      />
                    )}
                  </li>
                ))}
            </ul>
            {context.canEdit && (
              <form onSubmit={(event) => void add(event, category)} className="flex gap-2">
                <Input name="body" aria-label={`${t[category]}: ${t.retroPlaceholder}`} placeholder={t.retroPlaceholder} required maxLength={1000} className="h-8! flex-1" />
                <Button type="submit" size="sm" icon="plus">{dict.common.add}</Button>
              </form>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function SprintsView({ sprints, storiesBySprint, ...rest }: BoardContext & { storiesBySprint: Record<string, StoryDto[]> }) {
  const context: BoardContext = { ...rest, sprints };
  const { projectId, columns, canEdit } = context;
  const { dict, locale } = useI18n();
  const t = dict.sprints;
  const { run, pending } = useAction();
  const [creating, setCreating] = useState(false);
  const [finishing, setFinishing] = useState<SprintDto | null>(null);
  const [target, setTarget] = useState("");
  const [deleting, setDeleting] = useState<SprintDto | null>(null);
  const { selected, open, close } = useSelectedStory(Object.values(storiesBySprint).flat());
  const hasActive = sprints.some((sprint) => sprint.status === "active");
  const done = doneColumnId(columns);
  const format = new Intl.DateTimeFormat(INTL_LOCALES[locale], { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const date = (day: string) => format.format(new Date(`${day}T00:00:00Z`));
  // Active first, then planned, then finished (newest first).
  const order = { active: 0, planned: 1, completed: 2 };
  const sorted = [...sprints].sort(
    (a, b) => order[a.status] - order[b.status] || (a.status === "completed" ? b.endDate.localeCompare(a.endDate) : a.startDate.localeCompare(b.startDate)),
  );
  const unfinished = finishing ? (storiesBySprint[finishing.id] ?? []).filter((story) => story.columnId !== done).length : 0;

  // Two weeks from today unless chosen otherwise.
  const [dates, setDates] = useState({ startDate: "", endDate: "" });
  const openCreate = () => {
    const iso = (offset: number) => {
      const day = new Date();
      day.setDate(day.getDate() + offset);
      return dayIso(day.getFullYear(), day.getMonth(), day.getDate());
    };
    setDates({ startDate: iso(0), endDate: iso(13) });
    setCreating(true);
  };

  const create = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = { ...Object.fromEntries(new FormData(event.currentTarget)), ...dates };
    if (await run(() => createSprintAction(projectId, data))) setCreating(false);
  };
  const createButton = canEdit && (
    <Button variant="primary" icon="plus" onClick={openCreate}>{t.newSprint}</Button>
  );

  return (
    <div className="flex flex-col gap-4 px-4 py-2 sm:px-5">
      {sorted.length === 0 ? (
        <EmptyState icon="sprint" title={t.emptyTitle} message={t.emptyMessage}>{createButton}</EmptyState>
      ) : (
        <div className="flex justify-end">{createButton}</div>
      )}
      {sorted.map((sprint) => {
        const stories = storiesBySprint[sprint.id] ?? [];
        return (
          <Card key={sprint.id}>
            <div className="flex flex-col gap-3">
              <header className="flex flex-wrap items-center gap-3">
                <h2 className="text-[17px] font-semibold tracking-tight">{sprint.name}</h2>
                <Tag tone={sprint.status === "active" ? "lime" : sprint.status === "planned" ? "violet" : "neutral"}>{t[sprint.status]}</Tag>
                <Mono>{date(sprint.startDate)} – {date(sprint.endDate)}</Mono>
                <span className="ml-auto flex flex-wrap gap-2">
                  {canEdit && sprint.status === "planned" && (
                    <Button size="sm" variant="primary" icon="play" disabled={hasActive || pending} onClick={() => void run(() => setSprintStatusAction(projectId, sprint.id, "active"))}>
                      {t.startSprint}
                    </Button>
                  )}
                  {canEdit && sprint.status === "active" && (
                    <>
                      <Button size="sm" variant="ghost" icon="undo" disabled={pending} onClick={() => void run(() => undoSprintStartAction(projectId, sprint.id))}>
                        {t.undoStart}
                      </Button>
                      <Button size="sm" variant="primary" icon="flag" onClick={() => { setTarget(""); setFinishing(sprint); }}>{t.finish}</Button>
                    </>
                  )}
                  {canEdit && <IconButton icon="trash" label={`${t.deleteTitle}: ${sprint.name}`} onClick={() => setDeleting(sprint)} />}
                </span>
              </header>
              {sprint.goal && <p className="text-sm text-mute">{sprint.goal}</p>}
              <p className="text-xs text-mute">{fmt(t.summary, { stories: sprint.storyCount, hours: sprint.totalHours })}</p>
              <div className="grid items-start gap-5 border-t border-line pt-3 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
                {stories.length > 0 ? (
                  <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
                    {stories.map((story) => (
                      <li key={story.id}>
                        <button type="button" onClick={() => open(story.id)} className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-sunk">
                          <StateGlyph fraction={storyFraction(story, columns)} />
                          <Mono>{story.key}</Mono>
                          <span className="min-w-0 flex-1 truncate text-[13px]">{story.title}</span>
                          {story.estimatedHours !== null && <Mono>{story.estimatedHours} h</Mono>}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-line px-3 py-6 text-xs text-mute">
                    <Icon name="list" />
                    {dict.board.noTasks}
                  </p>
                )}
                {sprint.status === "completed" ? <Retro context={context} sprint={sprint} /> : <Capacity context={context} sprint={sprint} stories={stories} />}
              </div>
            </div>
          </Card>
        );
      })}

      <Dialog open={creating} onClose={() => setCreating(false)} title={t.newSprint}>
        <form onSubmit={create} className="grid gap-3 sm:grid-cols-2">
          <Field label={t.name} className="sm:col-span-2">
            <Input name="name" required maxLength={100} defaultValue={`Sprint ${sprints.length + 1}`} />
          </Field>
          <Field label={t.goal} className="sm:col-span-2">
            <Textarea name="goal" rows={3} maxLength={2000} />
          </Field>
          <Field group label={t.start}>
            <DatePicker label={t.start} value={dates.startDate} onChange={(day) => day && setDates((current) => ({ ...current, startDate: day }))} />
          </Field>
          <Field group label={t.end}>
            <DatePicker label={t.end} value={dates.endDate} onChange={(day) => day && setDates((current) => ({ ...current, endDate: day }))} />
          </Field>
          <Button type="submit" variant="primary" icon="plus" loading={pending} className="justify-self-end sm:col-span-2">{dict.common.create}</Button>
        </form>
      </Dialog>

      <Dialog
        open={finishing !== null}
        onClose={() => setFinishing(null)}
        title={t.finish}
        footer={
          <div className="flex justify-end gap-2">
            <Button icon="x" onClick={() => setFinishing(null)}>{dict.common.cancel}</Button>
            <Button
              variant="primary"
              icon="flag"
              loading={pending}
              onClick={async () => {
                if (finishing && (await run(() => finishSprintAction(projectId, finishing.id, { targetSprintId: target || null })))) setFinishing(null);
              }}
            >
              {t.finish}
            </Button>
          </div>
        }
      >
        <Field group label={fmt(t.finishMessage, { count: unfinished })}>
          <Select
            label={fmt(t.finishMessage, { count: unfinished })}
            value={target}
            onChange={setTarget}
            options={[
              { value: "", label: t.toBacklog, icon: <Icon name="list" className="text-mute" /> },
              ...sprints.filter((sprint) => sprint.status === "planned").map((sprint) => ({ value: sprint.id, label: sprint.name, icon: <Icon name="sprint" className="text-mute" /> })),
            ]}
          />
        </Field>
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
          if (deleting) await run(() => deleteSprintAction(projectId, deleting.id));
          setDeleting(null);
        }}
      />
      <TaskPanel {...context} story={selected} onClose={close} />
    </div>
  );
}
