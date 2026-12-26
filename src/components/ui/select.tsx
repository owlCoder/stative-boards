"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Icon } from "./icons";
import { Popover } from "./popover";

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  icon?: ReactNode;
  hint?: string;
}

/** Replaces the system <select>: same keyboard behaviour, our look. */
export function Select<T extends string>({ label, value, options, onChange, disabled, className }: {
  /** Accessible name. */
  label: string;
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  className?: string;
}) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const listId = useId();
  const selected = options.find((option) => option.value === value);

  const focusSelected = (list: HTMLDivElement | null) => {
    if (!list || list.contains(document.activeElement)) return;
    const item = list.querySelector<HTMLElement>('[aria-selected="true"]') ?? list.querySelector<HTMLElement>("[role=option]");
    // After the popover is shown.
    requestAnimationFrame(() => item?.focus());
  };

  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = [...event.currentTarget.querySelectorAll<HTMLElement>("[role=option]")];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const letter = event.key.length === 1 ? event.key.toLocaleLowerCase() : "";
    const next =
      event.key === "ArrowDown" ? Math.min(items.length - 1, at + 1)
      : event.key === "ArrowUp" ? Math.max(0, at - 1)
      : event.key === "Home" ? 0
      : event.key === "End" ? items.length - 1
      : letter.trim() ? items.findIndex((item, index) => index > at && item.textContent?.toLocaleLowerCase().startsWith(letter))
      : -1;
    if (next === -1) return;
    event.preventDefault();
    items[next]?.focus();
  };

  return (
    <>
      <button
        ref={anchor}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        disabled={disabled}
        onClick={() => setOpen((shown) => !shown)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className={`flex h-10 min-w-0 items-center gap-2 rounded-[10px] border bg-surf px-3 text-left text-sm disabled:cursor-default disabled:opacity-60 ${open ? "border-ink" : "border-line enabled:hover:border-mute"} ${className ?? "w-full"}`}
      >
        {selected?.icon}
        <span className="min-w-0 flex-1 truncate">{selected?.label}</span>
        <Icon name="chevron" size={14} className={`text-mute ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <Popover anchor={anchor} matchWidth onClose={() => setOpen(false)} className="max-h-72 max-w-[calc(100vw-16px)] overflow-y-auto">
          <div ref={focusSelected} id={listId} role="listbox" aria-label={label} onKeyDown={move} className="flex flex-col gap-0.5">
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={option.value === value}
                onClick={() => {
                  setOpen(false);
                  anchor.current?.focus();
                  if (option.value !== value) onChange(option.value);
                }}
                className={`flex min-h-9 items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13.5px] outline-none hover:bg-sunk focus-visible:bg-sunk ${option.value === value ? "font-semibold" : ""}`}
              >
                {option.icon && <span aria-hidden="true" className="flex">{option.icon}</span>}
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{option.label}</span>
                  {option.hint && <span className="block text-xs font-normal text-mute">{option.hint}</span>}
                </span>
                <Icon name="check" size={14} className={option.value === value ? "" : "invisible"} />
              </button>
            ))}
          </div>
        </Popover>
      )}
    </>
  );
}
