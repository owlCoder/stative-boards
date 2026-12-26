"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { closestCorners, DndContext, DragOverlay, useDroppable, type DragEndEvent, type DragOverEvent, type DragStartEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Button, ButtonLink, EmptyState, IconButton, Input, Segmented } from "@/components/ui/controls";
import { AvatarStack, Mono, StateGlyph } from "@/components/ui/display";
import { Icon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/overlay";
import { Select } from "@/components/ui/select";
import { LabelDot } from "@/features/labels/LabelChip";
import { columnFraction, storyFraction } from "@/domain/services/story-state";
import { fullName, type BoardColumnWithStories, type StoryDto, type StoryTaskDto } from "@/domain/types";
import { fmt } from "@/i18n/config";
import { translateError } from "@/i18n/errors";
import { useI18n } from "@/i18n/I18nProvider";
import { moveStoryAction } from "@/lib/actions/board.actions";
import { NewStoryDialog } from "./NewStoryDialog";
import { SortableStory } from "./SortableStory";
import { SprintPulse } from "./SprintPulse";
import { StoryCard } from "./StoryCard";
import { TaskPanel, type BoardContext } from "./TaskPanel";
import { useDragSensors } from "./useDragSensors";
import { useSelectedStory } from "./useSelectedStory";

interface BoardViewProps extends Omit<BoardContext, "columns"> {
  columns: BoardColumnWithStories[];
  steps: Record<string, StoryTaskDto[]>;
  today: string;
}

const columnOf = (columns: BoardColumnWithStories[], id: string) =>
  columns.find((column) => column.id === id) ?? columns.find((column) => column.stories.some((story) => story.id === id));

function Column({ column, index, columns, visible, steps, dragDisabled, canEdit, onOpen, onAdd }: {
  column: BoardColumnWithStories;
  index: number;
  columns: BoardColumnWithStories[];
  visible: StoryDto[];
  steps: Record<string, StoryTaskDto[]>;
  dragDisabled: boolean;
  canEdit: boolean;
  onOpen: (id: string) => void;
  onAdd: () => void;
}) {
  const { dict } = useI18n();
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  const over = column.wipLimit !== null && column.stories.length > column.wipLimit;
  return (
    <section aria-label={column.name} className="flex min-w-0 flex-1 flex-col gap-2 rounded-2xl bg-sunk/55 p-2">
      <header className="flex h-8 items-center gap-2 px-1.5">
        <StateGlyph fraction={columnFraction(column.id, columns)} />
        <h2 className="truncate text-[13px] font-semibold">{column.name}</h2>
        <Mono>{column.stories.length}</Mono>
        <span className="ml-auto flex items-center gap-2">
          {column.wipLimit !== null && <Mono className={over ? "text-ora!" : ""}>{fmt(dict.board.wip, { limit: column.wipLimit })}</Mono>}
          {canEdit && <IconButton icon="plus" label={fmt(dict.board.newStoryIn, { column: column.name })} onClick={onAdd} />}
        </span>
      </header>
      <SortableContext items={visible.map((story) => story.id)} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className={`flex min-h-24 flex-1 flex-col gap-2 rounded-xl ${isOver ? "bg-sunk" : ""}`}>
          {visible.map((story) => (
            <SortableStory key={story.id} id={story.id} disabled={dragDisabled} label={`${story.key} ${story.title}`} onOpen={() => onOpen(story.id)}>
              <StoryCard
                story={story}
                fraction={storyFraction(story, columns)}
                compact={column.isDone}
                steps={index > 0 && !column.isDone ? steps[story.id] : undefined}
              />
            </SortableStory>
          ))}
          {visible.length === 0 && (
            <p className="flex min-h-24 flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-line px-3 text-center text-xs text-mute">
              <Icon name={column.isDone ? "check" : "board"} size={18} />
              {canEdit && !dragDisabled ? dict.board.dropHere : dict.board.noTasks}
            </p>
          )}
        </div>
      </SortableContext>
    </section>
  );
}

export function BoardView({ columns: serverColumns, steps, today, ...context }: BoardViewProps) {
  const { projectId, members, sprints, currentUserId, canEdit } = context;
  const router = useRouter();
  const showToast = useToast();
  const { dict, locale } = useI18n();
  const t = dict.board;
  const sensors = useDragSensors();
  const activeSprint = sprints.find((sprint) => sprint.status === "active") ?? null;

  // Optimistic order while dragging; replaced whenever the server sends new data.
  const [columns, setColumns] = useState(serverColumns);
  const [seen, setSeen] = useState(serverColumns);
  if (seen !== serverColumns) {
    setSeen(serverColumns);
    setColumns(serverColumns);
  }
  const before = useRef(serverColumns);
  const [dragged, setDragged] = useState<StoryDto | null>(null);
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<"all" | "mine">("all");
  const [label, setLabel] = useState("");
  const [phoneColumn, setPhoneColumn] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);

  const stories = columns.flatMap((column) => column.stories);
  const { selected, open, close } = useSelectedStory(stories);
  const needle = query.trim().toLowerCase();
  const filtered = needle !== "" || scope === "mine" || label !== "";
  const matches = (story: StoryDto) =>
    (scope === "all" || story.assigneeId === currentUserId) &&
    (label === "" || story.labels.some((item) => item.id === label)) &&
    (needle === "" || `${story.key} ${story.title} ${story.assigneeName ?? ""}`.toLowerCase().includes(needle));
  // A filtered list has no meaningful drop position.
  const dragDisabled = !canEdit || filtered;
  const shownOnPhone = columns.find((column) => column.id === phoneColumn) ?? columns[1] ?? columns[0];

  if (!activeSprint) {
    return (
      <div className="px-4 py-2 sm:px-5">
        <EmptyState icon="sprint" title={t.emptySprintTitle} message={t.emptySprintMessage}>
          <ButtonLink href={`/projects/${projectId}/sprints`} variant="primary" icon="sprint">{t.openSprints}</ButtonLink>
        </EmptyState>
      </div>
    );
  }

  const onDragStart = ({ active }: DragStartEvent) => {
    before.current = columns;
    setDragged(stories.find((story) => story.id === active.id) ?? null);
  };
  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return;
    setColumns((current) => {
      const from = columnOf(current, String(active.id));
      const to = columnOf(current, String(over.id));
      const story = from?.stories.find((item) => item.id === active.id);
      if (!from || !to || !story || from.id === to.id) return current;
      return current.map((column) => {
        if (column.id === from.id) return { ...column, stories: column.stories.filter((item) => item.id !== story.id) };
        if (column.id !== to.id) return column;
        const at = column.stories.findIndex((item) => item.id === over.id);
        const next = [...column.stories];
        next.splice(at === -1 ? next.length : at, 0, { ...story, columnId: column.id });
        return { ...column, stories: next };
      });
    });
  };
  const onDragEnd = async ({ active, over }: DragEndEvent) => {
    setDragged(null);
    const column = columnOf(columns, String(active.id));
    if (!over || !column) return setColumns(before.current);
    const from = column.stories.findIndex((story) => story.id === active.id);
    const target = column.stories.findIndex((story) => story.id === over.id);
    const toIndex = target === -1 ? from : target;
    setColumns((current) => current.map((item) => (item.id === column.id ? { ...item, stories: arrayMove(item.stories, from, toIndex) } : item)));
    const previous = before.current.find((item) => item.id === column.id)?.stories.findIndex((story) => story.id === active.id);
    if (previous === toIndex) return;
    const result = await moveStoryAction(projectId, { storyId: String(active.id), toColumnId: column.id, toIndex }).catch(() => null);
    if (!result?.ok) {
      setColumns(before.current);
      showToast(result ? translateError(result.error, locale) : dict.common.networkError, false);
    }
    router.refresh();
  };

  const grid = columns
    .map((column, index) => (column.isDone ? "minmax(200px,0.9fr)" : index === 1 ? "minmax(250px,1.45fr)" : "minmax(210px,1fr)"))
    .join(" ");
  const columnProps = (column: BoardColumnWithStories) => ({
    column,
    columns,
    index: columns.indexOf(column),
    visible: column.stories.filter(matches),
    steps,
    dragDisabled,
    canEdit,
    onOpen: open,
    onAdd: () => setAdding(column.id),
  });

  return (
    <>
      <SprintPulse sprint={activeSprint} stories={stories} members={members} today={today} />
      <div className="flex flex-wrap items-center gap-2 px-4 pt-4 sm:px-5">
        <Input type="search" icon="search" aria-label={t.search} placeholder={t.search} value={query} onChange={(event) => setQuery(event.target.value)} className="w-full sm:w-64" />
        <Segmented
          label={dict.story.assignee}
          value={scope}
          onChange={setScope}
          options={[
            { value: "all", label: t.everyone, icon: "users" },
            { value: "mine", label: t.onlyMine, icon: "user" },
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
        <span className="ml-auto flex items-center gap-3">
          <AvatarStack names={members.map(fullName)} />
          {canEdit && (
            <Button variant="primary" icon="plus" onClick={() => setAdding(columns[0]?.id ?? null)}>{t.newStory}</Button>
          )}
        </span>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={onDragStart} onDragOver={onDragOver} onDragEnd={(event) => void onDragEnd(event)}>
        <div className="hidden min-h-64 flex-1 gap-3 overflow-x-auto px-5 pt-3 md:grid" style={{ gridTemplateColumns: grid }}>
          {columns.map((column) => <Column key={column.id} {...columnProps(column)} />)}
        </div>
        <div className="px-4 pt-3 md:hidden">
          <Segmented
            label={dict.story.column}
            className="mb-3 overflow-x-auto"
            value={shownOnPhone?.id ?? ""}
            onChange={setPhoneColumn}
            options={columns.map((column) => ({
              value: column.id,
              label: (
                <>
                  <StateGlyph fraction={columnFraction(column.id, columns)} />
                  {column.id === shownOnPhone?.id ? column.name : null} {column.stories.length}
                </>
              ),
            }))}
          />
        </div>
        <DragOverlay>
          {dragged && <div className="rotate-1"><StoryCard story={dragged} fraction={storyFraction(dragged, columns)} /></div>}
        </DragOverlay>
      </DndContext>
      {/* Phones show one column at a time, outside the drag context of the grid. */}
      <div className="flex flex-col px-4 md:hidden">
        <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={onDragStart} onDragEnd={(event) => void onDragEnd(event)}>
          {shownOnPhone && <Column {...columnProps(shownOnPhone)} />}
        </DndContext>
      </div>

      <NewStoryDialog
        projectId={projectId}
        open={adding !== null}
        columnId={adding}
        title={fmt(t.newStoryIn, { column: columns.find((column) => column.id === adding)?.name ?? "" })}
        onClose={() => setAdding(null)}
      />
      <TaskPanel {...context} columns={columns} story={selected} onClose={close} />
    </>
  );
}
