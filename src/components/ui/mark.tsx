export const MARK_BOWL = "M47.16 11.75A17.5 17.5 0 1 0 32 38V29A8.5 8.5 0 1 1 39.36 16.25Z";
export const MARK_TAIL = "M32 29A17.5 17.5 0 1 1 16.84 55.25L24.64 50.75A8.5 8.5 0 1 0 32 38Z";

/** The company's Stative mark: a filled upper bowl and an outlined lower one around a dot. */
export function StativeMark({ size = 28, accent = "currentColor" }: { size?: number; accent?: string }) {
  return (
    <svg width={size} height={size} viewBox="1 4 62 62" aria-hidden="true" className="shrink-0">
      <path d={MARK_BOWL} fill="currentColor" />
      <path d={MARK_TAIL} fill="none" stroke={accent} strokeWidth="3.4" strokeLinejoin="round" />
      <circle cx="32" cy="33.5" r="4.6" fill={accent} />
    </svg>
  );
}
