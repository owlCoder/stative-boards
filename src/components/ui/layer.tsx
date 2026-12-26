"use client";

import { useEffect, useRef, useState } from "react";
import { fmt } from "@/i18n/config";
import { useI18n } from "@/i18n/I18nProvider";
import { Icon } from "./icons";

interface Bubble {
  target: HTMLElement;
  text: string;
  invalid: boolean;
}

/**
 * Our versions of the two bubbles the browser would draw itself: the message on
 * an invalid form field, and the tooltip of an icon button (`data-tip`).
 */
export function BubbleLayer() {
  const { dict } = useI18n();
  const t = dict.validation;
  const ref = useRef<HTMLDivElement>(null);
  const [bubble, setBubble] = useState<Bubble | null>(null);

  useEffect(() => {
    const message = (field: HTMLInputElement) => {
      const { validity } = field;
      if (validity.valueMissing) return t.required;
      if (validity.typeMismatch) return field.type === "email" ? t.email : t.url;
      if (validity.tooShort) return fmt(t.minLength, { count: field.minLength });
      if (validity.rangeUnderflow || validity.rangeOverflow) return fmt(t.range, { min: field.min, max: field.max });
      return t.invalid;
    };
    const invalid = (event: Event) => {
      event.preventDefault();
      const field = event.target as HTMLInputElement;
      // Only the first invalid field of the form speaks.
      if (field.form?.querySelector(":invalid") !== field) return;
      field.focus();
      setBubble({ target: field, text: message(field), invalid: true });
    };
    const show = (event: Event) => {
      const target = (event.target as Element).closest?.<HTMLElement>("[data-tip]");
      if (target) setBubble((current) => (current?.invalid ? current : { target, text: target.dataset.tip!, invalid: false }));
    };
    const hide = () => setBubble((current) => (current?.invalid ? current : null));
    const reset = () => setBubble(null);
    const events: [string, EventListener][] = [
      ["invalid", invalid],
      ["pointerover", show],
      ["focusin", show],
      ["pointerout", hide],
      ["focusout", reset],
      ["pointerdown", reset],
      ["input", reset],
      ["scroll", reset],
    ];
    events.forEach(([name, listener]) => document.addEventListener(name, listener, true));
    return () => events.forEach(([name, listener]) => document.removeEventListener(name, listener, true));
  }, [t]);

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    if (box.matches(":popover-open")) box.hidePopover();
    if (!bubble?.target.isConnected) return;
    box.showPopover();
    const at = bubble.target.getBoundingClientRect();
    const below = at.bottom + 6;
    box.style.top = `${below + box.offsetHeight <= window.innerHeight - 4 ? below : at.top - box.offsetHeight - 6}px`;
    const left = bubble.invalid ? at.left : at.left + at.width / 2 - box.offsetWidth / 2;
    box.style.left = `${Math.max(8, Math.min(left, window.innerWidth - box.offsetWidth - 8))}px`;
  }, [bubble]);

  return (
    <div
      ref={ref}
      popover="manual"
      role={bubble?.invalid ? "alert" : "tooltip"}
      className={`pointer-events-none fixed inset-auto m-0 max-w-64 items-center gap-2 rounded-lg border-0 px-2.5 py-1.5 text-xs font-medium shadow-pop [&:popover-open]:flex ${bubble?.invalid ? "bg-orabg text-ora" : "bg-ink text-app"}`}
    >
      {bubble?.invalid && <Icon name="alert" size={14} />}
      {bubble?.text}
    </div>
  );
}
