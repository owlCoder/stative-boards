"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button, Card, IconButton, Input } from "@/components/ui/controls";
import { ConfirmDialog } from "@/components/ui/overlay";
import { Popover } from "@/components/ui/popover";
import { useAction } from "@/components/ui/use-action";
import { LABEL_COLORS, type LabelColor, type LabelDto } from "@/domain/types";
import { fmt } from "@/i18n/config";
import { useI18n } from "@/i18n/I18nProvider";
import { createLabelAction, deleteLabelAction, updateLabelAction } from "@/lib/actions/label.actions";
import { ColorSwatches } from "./ColorSwatches";
import { LabelDot } from "./LabelChip";

function ColorButton({ label, color, onChange }: { label: string; color: LabelColor; onChange: (color: LabelColor) => void }) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        ref={anchor}
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((shown) => !shown)}
        className="grid size-10 shrink-0 place-items-center rounded-[10px] border border-line bg-surf hover:border-mute"
      >
        <LabelDot color={color} size={14} />
      </button>
      {open && (
        <Popover anchor={anchor} onClose={() => setOpen(false)} keepOnTab className="p-2.5!">
          <ColorSwatches
            value={color}
            onChange={(next) => {
              setOpen(false);
              onChange(next);
            }}
          />
        </Popover>
      )}
    </>
  );
}

export function LabelSettings({ projectId, labels }: { projectId: string; labels: LabelDto[] }) {
  const { dict } = useI18n();
  const t = dict.labels;
  const { run, pending } = useAction();
  const [name, setName] = useState("");
  const [color, setColor] = useState<LabelColor>(LABEL_COLORS[0]);
  const [removing, setRemoving] = useState<LabelDto | null>(null);

  const add = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (await run(() => createLabelAction(projectId, { name, color }))) {
      setName("");
      setColor(LABEL_COLORS[(labels.length + 1) % LABEL_COLORS.length]);
    }
  };

  return (
    <Card icon="tag" title={t.title} description={t.hint}>
      <ul className="flex flex-col gap-2">
        {labels.map((label) => (
          <li key={label.id} className="flex items-center gap-2">
            <ColorButton
              label={`${t.color}: ${label.name}`}
              color={label.color}
              onChange={(next) => void run(() => updateLabelAction(projectId, label.id, { name: label.name, color: next }), dict.common.saved)}
            />
            <Input
              key={label.name}
              aria-label={t.name}
              defaultValue={label.name}
              maxLength={40}
              className="flex-1"
              onBlur={(event) => {
                const next = event.target.value.trim();
                if (next && next !== label.name) void run(() => updateLabelAction(projectId, label.id, { name: next, color: label.color }), dict.common.saved);
              }}
            />
            <IconButton icon="trash" label={`${dict.common.delete}: ${label.name}`} onClick={() => setRemoving(label)} />
          </li>
        ))}
      </ul>
      <form onSubmit={add} className={`flex gap-2 ${labels.length > 0 ? "mt-3 border-t border-line pt-3" : ""}`}>
        <ColorButton label={t.color} color={color} onChange={setColor} />
        <Input aria-label={t.newName} placeholder={t.newName} value={name} onChange={(event) => setName(event.target.value)} maxLength={40} required className="flex-1" />
        <Button type="submit" icon="plus" className="h-10" loading={pending}>{dict.common.add}</Button>
      </form>
      <ConfirmDialog
        open={removing !== null}
        danger
        title={t.deleteTitle}
        message={fmt(t.deleteMessage, { name: removing?.name ?? "" })}
        confirmLabel={dict.common.delete}
        loading={pending}
        onCancel={() => setRemoving(null)}
        onConfirm={async () => {
          if (removing) await run(() => deleteLabelAction(projectId, removing.id));
          setRemoving(null);
        }}
      />
    </Card>
  );
}
