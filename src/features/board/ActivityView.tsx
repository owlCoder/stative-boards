"use client";

import { useEffect, useState } from "react";
import { Spinner } from "@/components/ui/controls";
import { Calendar, monthOf } from "@/components/ui/date";
import { getDaysInMonth, getSelectedLabel, dayIso } from "@/components/ui/calendar-utils";
import { Icon } from "@/components/ui/icons";
import { Mono } from "@/components/ui/display";
import { INTL_LOCALES } from "@/i18n/config";
import { useI18n } from "@/i18n/I18nProvider";
import { getActivityDaysAction, getProjectActivityAction } from "@/lib/actions/activity.actions";

type Activity = Extract<Awaited<ReturnType<typeof getProjectActivityAction>>, { ok: true }>["data"];

export function ActivityView({ projectId, today }: { projectId: string; today: string }) {
  const { dict, locale } = useI18n();
  const t = dict.activity;
  const intl = INTL_LOCALES[locale];
  const [selected, setSelected] = useState(today);
  const [month, setMonth] = useState(() => monthOf(today));
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [activity, setActivity] = useState<{ day: string; data: Activity } | null>(null);
  const days = getDaysInMonth(month.year, month.month);

  useEffect(() => {
    let cancelled = false;
    void getActivityDaysAction(projectId, dayIso(month.year, month.month, 1), dayIso(month.year, month.month, days)).then((result) => {
      if (!cancelled && result.ok) setCounts(Object.fromEntries(result.data.map((row) => [row.day, row.count])));
    });
    return () => {
      cancelled = true;
    };
  }, [projectId, month, days]);

  useEffect(() => {
    let cancelled = false;
    void getProjectActivityAction(projectId, selected).then((result) => {
      if (!cancelled && result.ok) setActivity({ day: selected, data: result.data });
    });
    return () => {
      cancelled = true;
    };
  }, [projectId, selected]);

  const current = activity?.day === selected ? activity.data : null;

  return (
    <div className="grid gap-4 px-4 py-2 sm:px-5 lg:grid-cols-[340px_minmax(0,1fr)]">
      <section className="self-start rounded-2xl border border-line bg-surf p-4">
        <Calendar month={month} onMonth={setMonth} selected={selected} today={today} marks={counts} onSelect={setSelected} />
      </section>
      <section className="rounded-2xl border border-line bg-surf p-5">
        <h2 className="mb-3 text-[15px] font-semibold first-letter:uppercase">{getSelectedLabel(intl, selected)}</h2>
        {!current ? (
          <Spinner />
        ) : (
          <>
            {current.dueStories.length > 0 && (
              <div className="mb-4 rounded-xl bg-orabg px-3 py-2 text-sm text-ora">
                <p className="flex items-center gap-2 font-semibold"><Icon name="clock" size={15} />{t.due}</p>
                <ul>{current.dueStories.map((title, index) => <li key={index}>{title}</li>)}</ul>
              </div>
            )}
            {current.events.length === 0 ? (
              <p className="flex items-center gap-2 text-sm text-mute"><Icon name="activity" />{t.empty}</p>
            ) : (
              <ol className="flex flex-col gap-2.5">
                {current.events.map((event) => (
                  <li key={event.id} className="flex gap-3 text-sm">
                    <Mono className="pt-1">{event.time}</Mono>
                    <p>
                      <strong className="font-semibold">{event.actorName}</strong>{" "}
                      <span className="text-mute">{t[event.type]}</span> {event.detail}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </>
        )}
      </section>
    </div>
  );
}
