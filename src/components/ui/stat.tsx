import { Icon, type IconName } from "./icons";

/** One headline number. `alert` marks it when it needs attention. */
export function StatTile({ icon, label, value, alert }: { icon: IconName; label: string; value: number; alert?: boolean }) {
  const warn = alert && value > 0;
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-surf p-4 shadow-card">
      <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${warn ? "bg-orabg text-ora" : "bg-lime text-[#101112]"}`}>
        <Icon name={icon} size={21} />
      </span>
      <span className="min-w-0">
        <span className={`block text-2xl leading-7 font-bold tracking-tight tabular-nums ${warn ? "text-ora" : ""}`}>{value}</span>
        <span className="block text-[12.5px] leading-tight text-mute">{label}</span>
      </span>
    </div>
  );
}
