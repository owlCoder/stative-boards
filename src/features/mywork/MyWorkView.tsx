"use client";

import { EmptyState } from "@/components/ui/controls";
import { Mono } from "@/components/ui/display";
import { Icon, type IconName } from "@/components/ui/icons";
import { StatTile } from "@/components/ui/stat";
import { isOverdue, type MyWorkItem } from "@/domain/types";
import { Page } from "@/features/shell/PageHeader";
import { useI18n } from "@/i18n/I18nProvider";
import { dueWithinWeek } from "./due";
import { WorkRow } from "./WorkRow";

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
      {items.length > 0 && (
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile icon="clock" label={dict.overview.open} value={open.length} />
          <StatTile icon="alert" label={dict.overview.overdue} value={groups[0].items.length} alert />
          <StatTile icon="calendar" label={dict.overview.week} value={open.filter((item) => dueWithinWeek(item.dueDate, today)).length} />
          <StatTile icon="check" label={dict.overview.done} value={items.length - open.length} />
        </div>
      )}
      <div className="grid items-start gap-5 xl:grid-cols-2">
        {groups.filter((group) => group.items.length > 0).map((group) => (
          <section key={group.title}>
            <h2 className={`mb-2 flex items-center gap-2 text-[13px] font-semibold ${group.tone}`}>
              <Icon name={group.icon} size={16} />
              {group.title}
              <Mono>{group.items.length}</Mono>
            </h2>
            <ul className="flex flex-col gap-2">
              {group.items.map((item) => (
                <li key={item.id}>
                  <WorkRow item={item} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Page>
  );
}
