import type { ReactNode } from "react";
import type { StoryPriority } from "@/domain/types";

/** Task state, taken from the logo: hollow ring → filling → full. */
export function StateGlyph({ fraction, size = 16 }: { fraction: number; size?: number }) {
  const circumference = 2 * Math.PI * 2.2;
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
      {fraction <= 0 ? (
        <circle cx="8" cy="8" r="6.4" fill="none" stroke="var(--mute)" strokeWidth="1.5" strokeDasharray="2.6 2.4" />
      ) : fraction >= 1 ? (
        <>
          <circle cx="8" cy="8" r="7.2" fill="var(--lime)" />
          <path d="M4.8 8.2l2.2 2.2 4.2-4.6" fill="none" stroke="#101112" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <circle cx="8" cy="8" r="6.4" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <circle
            cx="8"
            cy="8"
            r="2.2"
            fill="none"
            stroke="currentColor"
            strokeWidth="4.4"
            strokeDasharray={`${circumference * fraction} ${circumference}`}
            transform="rotate(-90 8 8)"
          />
        </>
      )}
    </svg>
  );
}

const AVATAR_COLORS = ["#b3a6ff", "#ffb38a", "#8fdccb", "#f3d36b", "#9fd0ff", "#f5a9cf"];

export function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  return `${words[0]?.[0] ?? ""}${words.length > 1 ? words[words.length - 1][0] : ""}`.toUpperCase();
}

export function Avatar({ name, size = 24 }: { name: string; size?: number }) {
  const hash = [...name].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 997, 0);
  return (
    <span
      data-tip={name}
      aria-label={name}
      role="img"
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-[#101112]"
      style={{ width: size, height: size, background: AVATAR_COLORS[hash % AVATAR_COLORS.length], fontSize: Math.max(9, size * 0.38) }}
    >
      {initials(name)}
    </span>
  );
}

export function AvatarStack({ names, max = 5 }: { names: string[]; max?: number }) {
  return (
    <span className="flex items-center">
      {names.slice(0, max).map((name, index) => (
        <span key={index} className="-ml-1 rounded-full ring-2 ring-main first:ml-0">
          <Avatar name={name} size={28} />
        </span>
      ))}
      {names.length > max && <Mono className="ml-1.5">+{names.length - max}</Mono>}
    </span>
  );
}

export function Priority({ level, label }: { level: StoryPriority; label: string }) {
  const filled = level === "high" ? 3 : level === "medium" ? 2 : 1;
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" role="img" aria-label={label || undefined} aria-hidden={label ? undefined : true} className="shrink-0">
      {[0, 1, 2].map((bar) => (
        <rect
          key={bar}
          x={1 + bar * 4.4}
          y={9 - bar * 3.5}
          width="3"
          height={4 + bar * 3.5}
          rx="1"
          fill={level === "high" ? "var(--ora)" : "var(--mute)"}
          opacity={bar < filled ? 1 : 0.25}
        />
      ))}
    </svg>
  );
}

export function Tag({ tone = "neutral", children }: { tone?: "neutral" | "violet" | "orange" | "lime"; children: ReactNode }) {
  const tones = {
    neutral: "bg-sunk text-mute",
    violet: "bg-viobg text-vio",
    orange: "bg-orabg text-ora",
    lime: "bg-lime text-[#101112]",
  };
  return <span className={`whitespace-nowrap rounded-md px-2 py-1 text-[11.5px] font-medium leading-none ${tones[tone]}`}>{children}</span>;
}

export function Mono({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={`whitespace-nowrap font-mono text-[11.5px] leading-none text-mute ${className ?? ""}`}>{children}</span>;
}
