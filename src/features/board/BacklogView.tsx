"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { closestCenter, DndContext, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Button, EmptyState, Input } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icons";
import { Avatar, Mono, Priority, StateGlyph, Tag } from "@/components/ui/display";
import { useToast } from "@/components/ui/overlay";
import { Select } from "@/components/ui/select";
import { useAction } from "@/components/ui/use-action";
import { storyFraction } from "@/domain/services/story-state";
import type { StoryDto } from "@/domain/types";
import { fmt } from "@/i18n/config";
import { translateError } from "@/i18n/errors";
import { useI18n } from "@/i18n/I18nProvider";
import { LabelChip, LabelDot } from "@/features/labels/LabelChip";
import { moveStoryAction, updateStoryFullAction } from "@/lib/actions/board.actions";
import { NewStoryDialog } from "./NewStoryDialog";
import { SortableStory } from "./SortableStory";
import { BugMark } from "./StoryCard";
import { TaskPanel, type BoardContext } from "./TaskPanel";
import { useDragSensors } from "./useDragSensors";
import { useSelectedStory } from "./useSelectedStory";

export function BacklogView({ stories: serverStories, ...context }: BoardContext & { stories: StoryDto[] }) {
  const { projectId, columns, sprints, canEdit } = context;
  const router = useRouter();
  const showToast = useToast();
  const { dict, locale } = useI18n();
  const t = dict.backlog;
  const sensors = useDragSensors();
  const { run, pending } = useAction();
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState("");
  const [assignee, setAssignee] = useState("");
  const [label, setLabel] = useState("");
  const f = dict.filters;

  const [stories, setStories] = useState(serverStories);
  const [seen, setSeen] = useState(serverStories);
  if (seen !== serverStories) {
    setSeen(serverStories);
    setStories(serverStories);
  }

  // Work finished in an earlier sprint is history, not backlog.
  const completed = new Set(sprints.filter((sprint) => sprint.status === "completed").map((sprint) => sprint.id));
  const current = stories.filter((story) => !(story.completedAt && story.sprintId && completed.has(story.sprintId)));
  const needle = query.trim().toLocaleLowerCase();
  const visible = current.filter(
    (story) =>
      (!needle || `${story.key} ${story.title}`.toLocaleLowerCase().includes(needle)) &&
      (!priority || story.priority === priority) &&
      (!label || story.labels.some((item) => item.id === label)) &&
      (!assignee || (assignee === "-" ? !story.assigneeId : story.assigneeId === assignee)),
  );
  const filtering = Boolean(needle || priority || assignee || label);
  const clearFilters = () => {
    setQuery("");
    setPriority("");
    setAssignee("");
    setLabel("");
  };
  const targets = sprints.filter((sprint) => sprint.status !== "completed");
  const { selected, open, close } = useSelectedStory(stories);

  const onDragEnd = async ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    // Positions are counted in the whole list, including the rows hidden here.
    const from = stories.findIndex((story) => story.id === active.id);
    const to = stories.findIndex((story) => story.id === over.id);
    if (from === -1 || to === -1) return;
    const previous = stories;
    setStories(arrayMove(stories, from, to));
    const result = await moveStoryAction(projectId, { storyId: String(active.id), toColumnId: null, toIndex: to }).catch(() => null);
    if (!result?.ok) {
      setStories(previous);
      showToast(result ? translateError(result.error, locale) : dict.common.networkError, false);
    }
    router.refresh();
  };

  const assignSprint = (story: StoryDto, sprintId: string) => {
    const active = targets.find((sprint) => sprint.id === sprintId)?.status === "active";
    void run(
      () =>
        updateStoryFullAction(projectId, story.id, {
          title: story.title,
          description: story.description ?? "",
          assigneeId: story.assigneeId,
          estimatedHours: story.estimatedHours,
          priority: story.priority,
          dueDate: story.dueDate,
          sprintId: sprintId || null,
          columnId: active ? (columns[0]?.id ?? null) : null,
        }),
      dict.common.saved,
    );
  };

  return (
    <div className="px-4 py-2 sm:px-5">
      {current.length > 0 && (
        <>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Input
            type="search"
            icon="search"
            aria-label={f.search}
            placeholder={f.search}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="w-full sm:w-72"
          />
          <Select
            label={f.priority}
            value={priority}
            onChange={setPriority}
            className="w-44"
            options={[
              { value: "", label: f.anyPriority, icon: <Icon name="sliders" size={16} className="text-mute" /> },
              ...(["high", "medium", "low"] as const).map((level) => ({
                value: level,
                label: dict.story[level],
                icon: <Priority level={level} label={dict.story[level]} />,
              })),
            ]}
          />
          <Select
            label={f.assignee}
            value={assignee}
            onChange={setAssignee}
            className="w-52"
            options={[
              { value: "", label: f.anyone, icon: <Icon name="users" size={16} className="text-mute" /> },
              { value: "-", label: f.unassigned, icon: <Icon name="user" size={16} className="text-mute" /> },
              ...context.members.map((member) => {
                const name = `${member.firstName} ${member.lastName}`;
                return { value: member.userId, label: name, icon: <Avatar name={name} size={20} /> };
              }),
            ]}
          />
          {context.labels.length > 0 && (
            <Select
              label={dict.labels.filter}
              value={label}
              onChange={setLabel}
              className="w-48"
              options={[
                { value: "", label: dict.labels.any, icon: <Icon name="tag" size={16} className="text-mute" /> },
                ...context.labels.map((item) => ({ value: item.id, label: item.name, icon: <LabelDot color={item.color} size={10} /> })),
              ]}
            />
          )}
          {filtering && <Button variant="ghost" icon="x" onClick={clearFilters}>{f.clear}</Button>}
        </div>
        <div className="mb-3 flex min-h-9 flex-wrap items-center gap-3">
          <p className="flex items-center gap-2 text-[13px] text-mute">
            <Icon name="list" />
            {fmt(dict.sprints.summary, { stories: visible.length, hours: visible.reduce((sum, story) => sum + (story.estimatedHours ?? 0), 0) })}
          </p>
          {canEdit && (
            <Button variant="primary" icon="plus" className="ml-auto" onClick={() => setCreating(true)}>{dict.board.newStory}</Button>
          )}
        </div>
        </>
      )}
      {filtering && visible.length === 0 ? (
        <EmptyState icon="search" title={f.noMatch}>
          <Button icon="x" onClick={clearFilters}>{f.clear}</Button>
        </EmptyState>
      ) : current.length === 0 ? (
        <EmptyState icon="list" title={t.emptyTitle} message={t.emptyMessage}>
          {canEdit && <Button variant="primary" icon="plus" onClick={() => setCreating(true)}>{dict.board.newStory}</Button>}
        </EmptyState>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(event) => void onDragEnd(event)}>
          <SortableContext items={visible.map((story) => story.id)} strategy={verticalListSortingStrategy}>
            <ul className="flex flex-col gap-1.5">
              {visible.map((story) => (
                <li key={story.id} className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <SortableStory id={story.id} disabled={!canEdit} label={`${story.key} ${story.title}`} onOpen={() => open(story.id)}>
                      <div className="flex items-center gap-3 rounded-xl border border-line bg-surf px-3 py-2.5 hover:border-mute">
                        <StateGlyph fraction={storyFraction(story, columns)} />
                        <Mono className="hidden w-16 sm:inline">{story.key}</Mono>
                        <span className="min-w-0 flex-1 truncate text-sm">{story.title}</span>
                        {story.type === "bug" && <BugMark />}
                        {story.labels.length > 0 && (
                          <span className="hidden items-center gap-1 lg:flex">
                            {story.labels.map((item) => <LabelChip key={item.id} label={item} />)}
                          </span>
                        )}
                        {story.attachmentCount > 0 && <Icon name="paperclip" size={15} className="text-mute" />}
                        {story.sprintName && <Tag tone="violet">{story.sprintName}</Tag>}
                        {story.estimatedHours !== null && <Mono>{story.estimatedHours} h</Mono>}
                        <Priority level={story.priority} label={`${dict.story.priority}: ${dict.story[story.priority]}`} />
                        {story.assigneeName ? <Avatar name={story.assigneeName} size={22} /> : <span className="size-[22px]" />}
                      </div>
                    </SortableStory>
                  </div>
                  {canEdit && targets.length > 0 && (
                    <span className="hidden md:block">
                      <Select
                        label={`${t.addToSprint}: ${story.key}`}
                        value={targets.some((sprint) => sprint.id === story.sprintId) ? story.sprintId! : ""}
                        disabled={pending}
                        onChange={(sprintId) => assignSprint(story, sprintId)}
                        className="w-44"
                        options={[
                          { value: "", label: dict.story.noSprint, icon: <Icon name="list" size={15} className="text-mute" /> },
                          ...targets.map((sprint) => ({ value: sprint.id, label: sprint.name, icon: <Icon name="sprint" size={15} className="text-mute" /> })),
                        ]}
                      />
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}
      <NewStoryDialog projectId={projectId} open={creating} columnId={null} title={dict.board.newStory} onClose={() => setCreating(false)} />
      <TaskPanel {...context} story={selected} onClose={close} />
    </div>
  );
}
