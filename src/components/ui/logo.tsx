import { MARK_BOWL, MARK_TAIL } from "./mark";

/**
 * Product logo: a whiteboard, with its pen tray, carrying the Stative mark.
 * The colours are fixed, so it reads the same on light and dark surfaces.
 */
export function BoardsLogo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
      <rect width="64" height="64" rx="15" fill="#c6ff3d" />
      <path d="M8 17a8 8 0 0 1 8-8h32a8 8 0 0 1 8 8v27a8 8 0 0 1-8 8H16a8 8 0 0 1-8-8z" fill="#101112" />
      <rect x="14" y="54.5" width="36" height="4" rx="2" fill="#101112" />
      <g transform="translate(32 30.5) scale(.6) translate(-32 -33.5)" strokeWidth="1.6" strokeLinejoin="round">
        <path d={MARK_BOWL} fill="#c6ff3d" stroke="#c6ff3d" />
        <path d={MARK_TAIL} fill="#fff" stroke="#fff" />
        <circle cx="32" cy="33.5" r="4.8" fill="#c6ff3d" />
      </g>
    </svg>
  );
}

export function Brand({ size = 32 }: { size?: number }) {
  return (
    <span className="flex items-center gap-2.5">
      <BoardsLogo size={size} />
      <span className="whitespace-nowrap text-[16px] font-bold tracking-tight">Stative Boards</span>
    </span>
  );
}
