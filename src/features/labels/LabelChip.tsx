import type { LabelColor, LabelDto } from "@/domain/types";

export function LabelDot({ color, size = 8 }: { color: LabelColor; size?: number }) {
  return <span aria-hidden="true" className="shrink-0 rounded-full" style={{ width: size, height: size, background: `var(--label-${color})` }} />;
}

export function LabelChip({ label }: { label: LabelDto }) {
  return (
    <span className="inline-flex max-w-40 items-center gap-1.5 rounded-md border border-line px-1.5 py-1 text-[11.5px] leading-none font-medium">
      <LabelDot color={label.color} />
      <span className="truncate">{label.name}</span>
    </span>
  );
}
