// The visual idea: before is a hollow frame, after is the same frame filled in.

export function Logo() {
  return (
    <svg viewBox="0 0 28 22" className="h-5.5 w-7 shrink-0" aria-hidden="true">
      <rect x="1" y="1" width="17" height="13" rx="3" className="fill-none stroke-ink" strokeWidth="2" />
      <rect x="9" y="7" width="19" height="15" rx="4" className="fill-accent" />
    </svg>
  );
}

/** Decorative: always write "Open" or "Fixed" next to it. */
export function StatusMark({ fixed }: { fixed: boolean }) {
  return (
    <svg viewBox="0 0 20 16" className="mt-1 h-4 w-5 shrink-0" aria-hidden="true">
      <rect
        x="1"
        y="1"
        width="18"
        height="14"
        rx="3"
        strokeWidth="2"
        className={fixed ? "fill-accent stroke-accent" : "fill-none stroke-ink"}
      />
    </svg>
  );
}
