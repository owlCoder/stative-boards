"use client";

import { useState } from "react";
import { DndContext, KeyboardSensor, PointerSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { Icon, type IconName } from "@/components/ui/icons";
import { fmt } from "@/i18n/config";
import { useI18n } from "@/i18n/I18nProvider";

const COLUMNS = ["todo", "doing", "done"] as const;
type Column = (typeof COLUMNS)[number];

const CARDS: { icon: IconName; hours: number; column: Column }[] = [
  { icon: "users", hours: 3, column: "todo" },
  { icon: "calendar", hours: 5, column: "todo" },
  { icon: "board", hours: 8, column: "doing" },
  { icon: "check", hours: 2, column: "done" },
];

/** A board to try before signing in. It keeps nothing. */
export function DemoBoard() {
  const { dict } = useI18n();
  const t = dict.auth.demo;
  const [places, setPlaces] = useState<Column[]>(() => CARDS.map((card) => card.column));
  const done = places.filter((place) => place === "done").length;
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 3 } }),
    useSensor(KeyboardSensor),
  );

  const drop = ({ active, over }: DragEndEvent) => {
    if (!over) return;
    setPlaces((current) => current.map((place, index) => (index === active.id ? (over.id as Column) : place)));
  };

  return (
    <div className="rounded-3xl border-2 border-[#101112] bg-white p-3 shadow-[0_8px_0_#101112]">
      <DndContext id="auth-demo" sensors={sensors} onDragEnd={drop}>
        <div className="grid grid-cols-3 gap-2">
          {COLUMNS.map((column) => (
            <DemoColumn key={column} id={column} title={t.columns[column]}>
              {CARDS.map((card, index) =>
                places[index] === column ? (
                  <DemoCard key={index} id={index} icon={card.icon} hours={card.hours} title={t.cards[index]} done={column === "done"} />
                ) : null,
              )}
            </DemoColumn>
          ))}
        </div>
      </DndContext>
      <div className="mt-3 flex items-center gap-3 px-1 text-[13px]">
        <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#e8e8e1]">
          <span className="block h-full rounded-full bg-[#101112] transition-[width] duration-300" style={{ width: `${(done / CARDS.length) * 100}%` }} />
        </span>
        <span className="font-semibold whitespace-nowrap">{fmt(t.progress, { done, total: CARDS.length })}</span>
      </div>
    </div>
  );
}

function DemoColumn({ id, title, children }: { id: Column; title: string; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div ref={setNodeRef} data-column={id} className={`flex min-h-56 flex-col gap-2 rounded-2xl p-2 ${isOver ? "bg-[#e4ff9e]" : "bg-[#f1f1ec]"}`}>
      <p className="px-1 text-xs font-bold tracking-wide uppercase">{title}</p>
      {children}
    </div>
  );
}

function DemoCard({ id, icon, hours, title, done }: { id: number; icon: IconName; hours: number; title: string; done: boolean }) {
  const { setNodeRef, attributes, listeners, transform, isDragging } = useDraggable({ id });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      style={{ transform: CSS.Translate.toString(transform) }}
      className={`relative touch-none rounded-xl border bg-white p-2.5 select-none ${
        isDragging ? "z-10 rotate-2 cursor-grabbing border-[#101112] shadow-lg" : "cursor-grab border-[#d9d9d0] hover:border-[#101112]"
      }`}
    >
      <p className="text-[13px] leading-snug font-semibold">{title}</p>
      <span className="mt-2 flex items-center justify-between text-xs text-[#5a5d56]">
        <span className={`grid size-6 place-items-center rounded-lg ${done ? "bg-[#c6ff3d] text-[#101112]" : "bg-[#f1f1ec]"}`}>
          <Icon name={done ? "check" : icon} size={14} />
        </span>
        <span className="flex items-center gap-1">
          <Icon name="clock" size={13} />
          {hours} h
        </span>
      </span>
    </div>
  );
}
