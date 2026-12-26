import { MARK_BOWL, MARK_TAIL } from "@/components/ui/mark";

const INK = "#101112";

function Note({ x, y, width, state }: { x: number; y: number; width: number; state: "open" | "half" | "done" }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={width} height="62" rx="12" fill="#fff" stroke={INK} strokeWidth="3" />
      {state === "done" ? (
        <>
          <circle cx="24" cy="23" r="9" fill="#c6ff3d" stroke={INK} strokeWidth="3" />
          <path d="M20 23l3 3 6-6" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <circle cx="24" cy="23" r="9" fill="none" stroke={INK} strokeWidth="3" strokeDasharray={state === "open" ? "4 4" : undefined} />
      )}
      {state === "half" && <path d="M24 23V14a9 9 0 0 1 0 18z" fill={INK} />}
      <path d={`M42 23h${width - 62}`} stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d={`M16 45h${(width - 32) * 0.6}`} stroke={INK} strokeWidth="5" strokeLinecap="round" opacity=".22" />
    </g>
  );
}

/** The sign-in illustration: a whiteboard with the Stative mark and three tasks moving along. */
export function BoardArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 640 500" aria-hidden="true" className={className}>
      <path d="M150 402l-46 88M490 402l46 88M60 490h520" fill="none" stroke={INK} strokeWidth="10" strokeLinecap="round" />
      <rect x="12" y="12" width="616" height="390" rx="28" fill="#f8f8f4" stroke={INK} strokeWidth="10" />
      <g transform="translate(62 50) scale(5.2) translate(-14.5 -3)">
        <path d={MARK_BOWL} fill={INK} />
        <path d={MARK_TAIL} fill="none" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        <circle cx="32" cy="33.5" r="4.6" fill="#c6ff3d" stroke={INK} strokeWidth="1.6" />
      </g>
      <Note x={304} y={74} width={282} state="done" />
      <Note x={332} y={176} width={254} state="half" />
      <Note x={304} y={278} width={282} state="open" />
      <path d="M232 405h176" stroke={INK} strokeWidth="18" strokeLinecap="round" />
    </svg>
  );
}
