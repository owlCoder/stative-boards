"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { INTL_LOCALES } from "@/i18n/config";
import { useI18n } from "@/i18n/I18nProvider";
import { dayIso, getDaysInMonth, getLeadingBlanks, getMonthLabel, getSelectedLabel, getWeekdayLabels } from "./calendar-utils";
import { Icon } from "./icons";
import { Popover } from "./popover";

export interface Month {
  year: number;
  month: number;
}

export const monthOf = (day: string): Month => ({ year: Number(day.slice(0, 4)), month: Number(day.slice(5, 7)) - 1 });

/** One month, Monday first. `marks` puts a dot under days that have something. */
export function Calendar({ month, onMonth, selected, today, marks, onSelect }: {
  month: Month;
  onMonth: (month: Month) => void;
  selected: string | null;
  today: string;
  marks?: Record<string, number>;
  onSelect: (day: string) => void;
}) {
  const { dict, locale } = useI18n();
  const intl = INTL_LOCALES[locale];
  const days = getDaysInMonth(month.year, month.month);
  const shift = (delta: number) => {
    const date = new Date(month.year, month.month + delta, 1);
    onMonth({ year: date.getFullYear(), month: date.getMonth() });
  };
  const arrows = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
    if (!step) return;
    const buttons = [...event.currentTarget.querySelectorAll<HTMLElement>("[data-date]")];
    const next = buttons[buttons.indexOf(document.activeElement as HTMLElement) + step];
    if (!next) return;
    event.preventDefault();
    next.focus();
  };
  const arrow = "flex size-8 items-center justify-center rounded-lg text-mute hover:bg-sunk hover:text-ink";

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <button type="button" aria-label={dict.common.previousMonth} onClick={() => shift(-1)} className={arrow}>
          <Icon name="back" />
        </button>
        <p className="text-sm font-semibold first-letter:uppercase">{getMonthLabel(intl, month.year, month.month)}</p>
        <button type="button" aria-label={dict.common.nextMonth} onClick={() => shift(1)} className={arrow}>
          <Icon name="next" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center" onKeyDown={arrows}>
        {getWeekdayLabels(intl).map((label, index) => (
          <span key={index} className="py-1 font-mono text-[10px] text-mute uppercase">{label}</span>
        ))}
        {Array.from({ length: getLeadingBlanks(month.year, month.month) }, (_, index) => <span key={`blank-${index}`} />)}
        {Array.from({ length: days }, (_, index) => {
          const day = dayIso(month.year, month.month, index + 1);
          return (
            <button
              key={day}
              type="button"
              data-date={day}
              aria-label={getSelectedLabel(intl, day)}
              aria-pressed={day === selected}
              onClick={() => onSelect(day)}
              className={`flex h-9 min-w-9 flex-col items-center justify-center rounded-lg font-mono text-xs ${day === selected ? "bg-lime font-semibold text-[#101112]" : day === today ? "bg-sunk font-semibold" : "hover:bg-sunk"}`}
            >
              {index + 1}
              {marks && <span className={`mt-0.5 size-1 rounded-full ${marks[day] ? "bg-current" : ""}`} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const localToday = () => {
  const now = new Date();
  return dayIso(now.getFullYear(), now.getMonth(), now.getDate());
};

/** Replaces the system date field. The value is an ISO day, or null. */
export function DatePicker({ label, value, onChange, disabled, clearable }: {
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
  disabled?: boolean;
  clearable?: boolean;
}) {
  const { dict, locale } = useI18n();
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState<Month>({ year: 2000, month: 0 });
  // Keyboard users start on the chosen day; arrows move from there.
  const focusDay = (box: HTMLDivElement | null) => {
    if (!box || box.contains(document.activeElement)) return;
    const cell = box.querySelector<HTMLElement>('[aria-pressed="true"]') ?? box.querySelector<HTMLElement>(`[data-date="${localToday()}"]`);
    requestAnimationFrame(() => cell?.focus());
  };
  const pick = (day: string | null) => {
    setOpen(false);
    anchor.current?.focus();
    if (day !== value) onChange(day);
  };

  return (
    <>
      <button
        ref={anchor}
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        data-value={value ?? ""}
        disabled={disabled}
        onClick={() => {
          setMonth(monthOf(value ?? localToday()));
          setOpen((shown) => !shown);
        }}
        className={`flex h-10 w-full items-center gap-2 rounded-[10px] border bg-surf px-3 text-left text-sm disabled:cursor-default disabled:opacity-60 ${open ? "border-ink" : "border-line enabled:hover:border-mute"}`}
      >
        <Icon name="calendar" size={15} className="text-mute" />
        <span className={`truncate ${value ? "" : "text-mute"}`}>
          {value ? getSelectedLabel(INTL_LOCALES[locale], value) : dict.common.chooseDate}
        </span>
      </button>
      {open && (
        <Popover anchor={anchor} onClose={() => setOpen(false)} className="w-[292px] p-3!">
          <div ref={focusDay}>
            <Calendar month={month} onMonth={setMonth} selected={value} today={localToday()} onSelect={pick} />
          </div>
          <div className="mt-2 flex justify-between border-t border-line pt-2">
            <button type="button" onClick={() => pick(localToday())} className="rounded-lg px-2 py-1 text-xs font-semibold hover:bg-sunk">
              {dict.common.today}
            </button>
            {clearable && value && (
              <button type="button" onClick={() => pick(null)} className="rounded-lg px-2 py-1 text-xs font-semibold text-mute hover:bg-sunk hover:text-ink">
                {dict.common.clearDate}
              </button>
            )}
          </div>
        </Popover>
      )}
    </>
  );
}
