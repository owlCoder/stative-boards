"use client";

import { Icon } from "@/components/ui/icons";
import { LABEL_COLORS, type LabelColor } from "@/domain/types";
import { useI18n } from "@/i18n/I18nProvider";

export function ColorSwatches({ value, onChange }: { value: LabelColor; onChange: (color: LabelColor) => void }) {
  const { dict } = useI18n();
  return (
    <div role="group" aria-label={dict.labels.color} className="flex gap-1">
      {LABEL_COLORS.map((color) => (
        <button
          key={color}
          type="button"
          aria-label={dict.labels.colors[color]}
          data-tip={dict.labels.colors[color]}
          aria-pressed={color === value}
          onClick={() => onChange(color)}
          className={`grid size-6 place-items-center rounded-full text-surf ${color === value ? "ring-2 ring-ink ring-offset-1 ring-offset-raise" : ""}`}
          style={{ background: `var(--label-${color})` }}
        >
          {color === value && <Icon name="check" size={13} />}
        </button>
      ))}
    </div>
  );
}
