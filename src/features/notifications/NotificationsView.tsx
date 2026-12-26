"use client";

import { useRouter } from "next/navigation";
import { Button, EmptyState } from "@/components/ui/controls";
import { Avatar, Mono } from "@/components/ui/display";
import { Icon } from "@/components/ui/icons";
import { useAction } from "@/components/ui/use-action";
import type { NotificationDto } from "@/domain/types";
import { taskHref } from "@/features/mywork/task-href";
import { Page } from "@/features/shell/PageHeader";
import { fmt } from "@/i18n/config";
import { useI18n } from "@/i18n/I18nProvider";
import { markAllNotificationsReadAction, markNotificationReadAction } from "@/lib/actions/notification.actions";

export function NotificationsView({ items }: { items: NotificationDto[] }) {
  const { dict } = useI18n();
  const t = dict.notifications;
  const router = useRouter();
  const { run, pending } = useAction();
  const unread = items.filter((item) => !item.read).length;

  const open = async (item: NotificationDto) => {
    // Marked first, so the counter is right on the page that opens.
    if (!item.read) await markNotificationReadAction(item.id);
    router.push(taskHref({ id: item.storyId, projectId: item.projectId, columnId: item.columnId, sprintId: item.sprintId }));
  };

  return (
    <Page
      title={t.title}
      actions={unread > 0 && (
        <Button icon="check" loading={pending} onClick={() => void run(() => markAllNotificationsReadAction())}>{t.markAll}</Button>
      )}
    >
      {items.length === 0 ? (
        <EmptyState icon="bell" title={t.emptyTitle} message={t.emptyMessage} />
      ) : (
        <ul className="flex max-w-3xl flex-col gap-2">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => void open(item)}
                className={`flex w-full items-start gap-3 rounded-2xl border px-4 py-3 text-left hover:border-mute ${item.read ? "border-line" : "border-line bg-surf shadow-card"}`}
              >
                <Avatar name={item.actorName || "?"} size={32} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm leading-snug">
                    <strong className="font-semibold">{item.actorName}</strong>{" "}
                    {item.type === "assigned" ? t.assigned : t.commented}{" "}
                    <strong className="font-semibold">{item.storyTitle}</strong>
                  </span>
                  {item.excerpt && <span className="mt-1 block truncate text-[13px] text-mute">{item.excerpt}</span>}
                  <Mono className="mt-1.5 flex items-center gap-1.5">
                    <Icon name={item.type === "assigned" ? "user" : "chat"} size={13} />
                    {item.storyKey} · {item.projectName} · {item.createdAt}
                  </Mono>
                </span>
                {!item.read && (
                  <span className="mt-1 size-2.5 shrink-0 rounded-full bg-lime ring-1 ring-ink">
                    <span className="sr-only">{fmt(t.unread, { count: 1 })}</span>
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
