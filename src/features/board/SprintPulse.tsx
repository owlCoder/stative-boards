"use client";

import { Avatar, Mono } from "@/components/ui/display";
import { sprintBurndown } from "@/domain/services/burndown";
import { formatHours, memberLoads } from "@/domain/services/sprint-capacity";
import type { ProjectMemberDto, SprintDto, StoryDto } from "@/domain/types";
import { fmt, INTL_LOCALES } from "@/i18n/config";
import { useI18n } from "@/i18n/I18nProvider";

const WIDTH = 440;
const HEIGHT = 84;

/** What is left in the sprint, how it went so far and who carries what. */
export function SprintPulse({ sprint, stories, members, today }: {
  sprint: SprintDto;
  stories: StoryDto[];
  members: ProjectMemberDto[];
  today: string;
}) {
  const { dict, locale } = useI18n();
  const t = dict.board;
  const { days, total, remaining } = sprintBurndown(stories, sprint, today);
  const left = remaining.at(-1) ?? total;
  const estimated = total > 0;
  const open = stories.filter((story) => story.sprintId === sprint.id && !story.completedAt).length;
  const span = Math.max(1, days.length - 1);
  const x = (day: number) => 6 + (day * (WIDTH - 12)) / span;
  const y = (hours: number) => 6 + ((total - hours) * (HEIGHT - 12)) / Math.max(1, total);
  const points = remaining.map((hours, day) => `${x(day).toFixed(1)},${y(hours).toFixed(1)}`).join(" ");
  const ideal = total * (1 - Math.min(1, Math.max(0, remaining.length - 1) / span));
  const daysLeft = days.filter((day) => day >= today).length;
  const short = new Intl.DateTimeFormat(INTL_LOCALES[locale], { day: "numeric", month: "short", timeZone: "UTC" });
  const date = (day: string) => short.format(new Date(`${day}T00:00:00Z`));
  const loads = memberLoads(members, stories, sprint).filter((load) => load.assignedHours > 0);

  return (
    <section
      aria-label={sprint.name}
      className="mx-4 grid items-center gap-5 rounded-2xl border border-line bg-surf px-5 py-4 sm:mx-5 lg:grid-cols-[180px_minmax(0,1fr)] xl:grid-cols-[190px_minmax(0,440px)_minmax(0,1fr)]"
    >
      <div>
        <p className="text-xs text-mute">
          {sprint.name} · {date(sprint.startDate)} – {date(sprint.endDate)}
        </p>
        <p className="mt-2 flex items-baseline gap-1.5">
          <span className="text-[44px] leading-none font-semibold tracking-tighter">{estimated ? left : open}</span>
          <span className="text-[13px] text-mute">{estimated ? t.hoursLeft : t.tasksLeft}</span>
        </p>
        <p className="mt-2 text-[12.5px] font-medium">
          {daysLeft === 0 ? t.sprintOver : fmt(t.daysLeft, { days: daysLeft })}
          {estimated && remaining.length > 0 && ` · ${left > ideal + total * 0.1 ? t.behind : t.onTrack}`}
        </p>
      </div>
      {!estimated && <p className="text-[12.5px] text-mute xl:col-span-2">{t.noEstimates}</p>}
      {estimated && (
        <>
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="hidden w-full sm:block" role="img" aria-label={fmt(t.chartLabel, { remaining: left, total })}>
            <path d={`M${x(0)} ${y(total)}L${x(span)} ${y(0)}`} stroke="var(--mute)" strokeWidth="1.2" strokeDasharray="3 4" fill="none" />
            {remaining.length > 0 && (
              <>
                <polygon points={`${x(0)},${y(0)} ${points} ${x(remaining.length - 1)},${y(0)}`} fill="var(--lime)" opacity="0.3" />
                <polyline points={points} fill="none" stroke="var(--progress)" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
                <circle cx={x(remaining.length - 1)} cy={y(left)} r="4.5" fill="var(--lime)" stroke="var(--ink)" strokeWidth="2" />
              </>
            )}
          </svg>
          <div className="flex flex-col gap-1.5 lg:col-span-2 xl:col-span-1 xl:border-l xl:border-line xl:pl-6">
            {loads.length === 0 && <p className="text-xs text-mute">{t.noLoad}</p>}
            {loads.slice(0, 5).map((load) => (
              <div key={load.userId} className="grid grid-cols-[22px_72px_minmax(0,1fr)_64px] items-center gap-2">
                <Avatar name={load.name} size={22} />
                <span className="truncate text-[12.5px]">{load.name.split(" ")[0]}</span>
                <span className="h-1.5 rounded-full bg-sunk">
                  <span
                    className={`block h-full rounded-full ${load.overloaded ? "bg-ora" : "bg-ink"}`}
                    style={{ width: `${load.sprintCapacityHours ? Math.min(100, (load.assignedHours / load.sprintCapacityHours) * 100) : 100}%` }}
                  />
                </span>
                <Mono className="text-right">
                  {load.assignedHours}
                  {load.sprintCapacityHours !== null && `/${formatHours(load.sprintCapacityHours)}`} h
                </Mono>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
