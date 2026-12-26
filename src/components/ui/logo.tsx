import { MARK_BOWL, MARK_TAIL } from "./mark";

/** Product logo: a whiteboard on its stand with the Stative mark drawn on it. */
export function BoardsLogo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
      <g stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" fill="none">
        <path d="M19 52l-5 9M45 52l5 9M9 52h46" />
      </g>
      <rect x="4.5" y="4.5" width="55" height="43" rx="10" fill="var(--lime, #c6ff3d)" stroke="currentColor" strokeWidth="4.5" />
      <g transform="translate(32 26) scale(.56) translate(-32 -33.5)">
        <path d={MARK_BOWL} fill="#101112" />
        <path d={MARK_TAIL} fill="none" stroke="#101112" strokeWidth="4.6" strokeLinejoin="round" />
        <circle cx="32" cy="33.5" r="5.2" fill="#101112" />
      </g>
    </svg>
  );
}

export function Brand({ size = 32 }: { size?: number }) {
  return (
    <span className="flex items-center gap-2.5">
      <BoardsLogo size={size} />
      <span className="text-[15.5px] font-semibold tracking-tight">Stative Boards</span>
    </span>
  );
}
