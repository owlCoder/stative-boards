"use client";

import Link from "next/link";
import { Mono, Priority, StateGlyph } from "@/components/ui/display";
import type { MyWorkItem } from "@/domain/types";
import { useI18n } from "@/i18n/I18nProvider";
import { taskHref } from "./task-href";

/** A task from any project, linking to where it sits. */
export function WorkRow({ item }: { item: MyWorkItem }) {
  const { dict } = useI18n();
  return (
    <Link
      href={taskHref(item)}
      className="flex min-h-16 items-center gap-3 rounded-2xl border border-line bg-surf px-4 py-2 hover:border-mute"
    >
      <StateGlyph fraction={item.completedAt ? 1 : item.columnId ? 0.5 : 0} size={20} />
      <span className="min-w-0 flex-1">
        <span className="block text-sm leading-snug font-medium">{item.title}</span>
        <Mono>{item.key} · {item.projectName}{item.columnName ? ` · ${item.columnName}` : ""}</Mono>
      </span>
      {item.dueDate && <Mono>{item.dueDate}</Mono>}
      <Priority level={item.priority} label={dict.story[item.priority]} />
    </Link>
  );
}
