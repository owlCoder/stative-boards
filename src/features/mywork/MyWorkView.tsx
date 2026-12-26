"use client";

import Link from "next/link";
import { EmptyState } from "@/components/ui/controls";
import { Mono, Priority, StateGlyph } from "@/components/ui/display";
import { Icon, type IconName } from "@/components/ui/icons";
import { isOverdue, type MyWorkItem } from "@/domain/types";
import { Page } from "@/features/shell/PageHeader";
import { useI18n } from "@/i18n/I18nProvider";

export function MyWorkView({ items, today }: { items: MyWorkItem[]; today: string }) {
  const { dict } = useI18n();
  const t = dict.myWork;
  const open = items.filter((item) => item.completedAt === null);
  const groups: { title: string; icon: IconName; tone: string; items: MyWorkItem[] }[] = [
    { title: t.overdue, icon: "alert", tone: "text-ora", items: open.filter((item) => isOverdue(item.dueDate, today)) },
    { title: t.open, icon: "clock", tone: "text-mute", items: open.filter((item) => !isOverdue(item.dueDate, today)) },
    { title: t.done, icon: "check", tone: "text-mute", items: items.filter((item) => item.completedAt !== null).slice(0, 20) },
  ];
  return (
    <Page title={t.title}>
      {items.length === 0 && <EmptyState icon="check" title={t.emptyTitle} message={t.emptyMessage} />}
      <div className="grid items-start gap-5 xl:grid-cols-2">
        {groups.filter((group) => group.items.length > 0).map((group) => (
          <section key={group.title}>
            <h2 className={`mb-2 flex items-center gap-2 text-[13px] font-semibold ${group.tone}`}>
              <Icon name={group.icon} size={15} />
              {group.title}
              <Mono>{group.items.length}</Mono>
            </h2>
            <ul className="flex flex-col gap-2">
              {group.items.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/projects/${item.projectId}/${item.columnId && item.sprintId ? "board" : "backlog"}?task=${item.id}`}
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
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Page>
  );
}
