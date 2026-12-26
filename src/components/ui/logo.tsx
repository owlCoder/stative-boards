/**
 * Product logo: cards on a board, arranged into an S, with one in progress.
 * The colours are fixed; the faint edge keeps the tile visible on dark surfaces.
 */
export function BoardsLogo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
      <rect width="64" height="64" rx="15" fill="#101112" />
      <rect x=".75" y=".75" width="62.5" height="62.5" rx="14.25" fill="none" stroke="#fff" strokeOpacity=".14" strokeWidth="1.5" />
      <g fill="#fff">
        <rect x="13" y="9" width="26" height="12" rx="4" />
        <rect x="42" y="9" width="9" height="12" rx="4" fillOpacity=".35" />
        <rect x="13" y="43" width="9" height="12" rx="4" fillOpacity=".35" />
        <rect x="25" y="43" width="26" height="12" rx="4" />
      </g>
      <rect x="13" y="25" width="38" height="14" rx="4" fill="#c6ff3d" />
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
