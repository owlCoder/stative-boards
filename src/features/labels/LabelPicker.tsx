"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button, Input } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icons";
import { Popover } from "@/components/ui/popover";
import { useAction } from "@/components/ui/use-action";
import { LABEL_COLORS, type LabelDto } from "@/domain/types";
import { useI18n } from "@/i18n/I18nProvider";
import { createLabelAction, setStoryLabelsAction } from "@/lib/actions/label.actions";
import { ColorSwatches } from "./ColorSwatches";
import { LabelChip, LabelDot } from "./LabelChip";

/** The labels of one task: tick the existing ones or make a new one. */
export function LabelPicker({ projectId, storyId, labels, selected, disabled }: {
  projectId: string;
  storyId: string;
  labels: LabelDto[];
  selected: LabelDto[];
  disabled: boolean;
}) {
  const { dict } = useI18n();
  const t = dict.labels;
  const { run, pending } = useAction();
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  // Each new label starts with the next colour.
  const [color, setColor] = useState(LABEL_COLORS[labels.length % LABEL_COLORS.length]);
  const chosen = new Set(selected.map((label) => label.id));

  const toggle = (id: string) => {
    const next = chosen.has(id) ? [...chosen].filter((other) => other !== id) : [...chosen, id];
    void run(() => setStoryLabelsAction(projectId, storyId, next));
  };
  const create = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const done = await run(async () => {
      const made = await createLabelAction(projectId, { name, color });
      return made.ok ? setStoryLabelsAction(projectId, storyId, [...chosen, made.data.id]) : made;
    });
    if (done) {
      setName("");
      setColor(LABEL_COLORS[(labels.length + 1) % LABEL_COLORS.length]);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((label) => <LabelChip key={label.id} label={label} />)}
        </div>
      )}
      {!disabled && (
        <button
          ref={anchor}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen((shown) => !shown)}
          className="flex h-10 items-center gap-2 rounded-[10px] border border-line bg-surf px-3 text-sm hover:border-mute"
        >
          <Icon name="tag" size={16} className="text-mute" />
          <span className="min-w-0 flex-1 truncate text-left">{t.choose}</span>
          <Icon name="chevron" size={16} className="text-mute" />
        </button>
      )}
      {open && (
        <Popover anchor={anchor} onClose={() => setOpen(false)} keepOnTab className="w-72">
          <div role="group" aria-label={t.title} className="flex max-h-56 flex-col overflow-y-auto">
            {labels.length === 0 && <p className="px-2.5 py-2 text-[13px] text-mute">{t.none}</p>}
            {labels.map((label) => (
              <button
                key={label.id}
                type="button"
                role="checkbox"
                aria-checked={chosen.has(label.id)}
                disabled={pending}
                onClick={() => toggle(label.id)}
                className="flex h-9 shrink-0 items-center gap-2.5 rounded-lg px-2.5 text-left text-[13.5px] hover:bg-sunk"
              >
                <span className={`grid size-[18px] place-items-center rounded-md border-[1.5px] ${chosen.has(label.id) ? "border-lime bg-lime text-[#101112]" : "border-mute"}`}>
                  {chosen.has(label.id) && <Icon name="check" size={13} />}
                </span>
                <LabelDot color={label.color} size={10} />
                <span className="truncate">{label.name}</span>
              </button>
            ))}
          </div>
          <form onSubmit={create} className="mt-1 flex flex-col gap-2 border-t border-line px-1.5 pt-2.5 pb-1.5">
            <Input aria-label={t.newName} placeholder={t.newName} value={name} onChange={(event) => setName(event.target.value)} maxLength={40} required />
            <ColorSwatches value={color} onChange={setColor} />
            <Button type="submit" icon="plus" loading={pending}>{t.create}</Button>
          </form>
        </Popover>
      )}
    </div>
  );
}
