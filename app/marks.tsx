import { STATUS_TEXT, type Status } from "@/lib/report-rules";

// The visual idea: before is a hollow frame, after is the same frame filled in.
// The logo, the status, the big numbers and the step markers are all made of it.

export function Logo() {
  return (
    <svg viewBox="0 0 28 22" className="h-6 w-7.5 shrink-0" aria-hidden="true">
      <rect x="1.25" y="1.25" width="16" height="12.5" rx="3" className="fill-none stroke-ink" strokeWidth="2.5" />
      <rect x="9" y="7" width="19" height="15" rx="4" className="fill-accent" />
    </svg>
  );
}

const FRAME = { x: 1.5, y: 1.5, width: 23, height: 17, rx: 4 };

/** Decorative: always write the status next to it. It is as tall as that text.
 * `fills` plays a fixed one filling in. */
export function StatusMark({ status, fills = false }: { status: Status; fills?: boolean }) {
  return (
    <svg viewBox="0 0 26 20" className="h-[1.2em] w-[1.56em] shrink-0 overflow-visible" aria-hidden="true" fill="none" strokeWidth="3">
      {status === "still_broken" ? (
        // The frame, broken in two.
        <path
          d="M11 1.5H5.5a4 4 0 0 0-4 4v5a4 4 0 0 0 4 4H8M15 5.5h5.5a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4H12"
          className="stroke-ink"
        />
      ) : (
        <rect {...FRAME} className="stroke-ink" />
      )}
      {status === "fix_in" && <path d="M13 5v10H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" className="fill-accent" />}
      {status === "fixed" && (
        <rect {...FRAME} className={`fill-accent stroke-accent ${fills ? "fills" : ""}`} />
      )}
    </svg>
  );
}

export function StatusWord({ status, fills }: { status: Status; fills?: boolean }) {
  return (
    <p className="wide flex items-center gap-2 leading-6 whitespace-nowrap">
      <StatusMark status={status} fills={fills} />
      {STATUS_TEXT[status]}
    </p>
  );
}

/** A big number, hollow, with `fill` of it (0 to 1) solid. `from` plays the fill up to full instead. */
export function Numeral({
  number,
  fill = 1,
  from,
  className = "",
}: {
  number: number;
  fill?: number;
  from?: number;
  className?: string;
}) {
  return (
    <span className="word relative inline-block">
      {number}
      <span
        aria-hidden="true"
        className={`solid absolute inset-0 ${from === undefined ? "" : "fills"} ${className}`}
        style={
          from === undefined
            ? { clipPath: `inset(-10% ${100 - fill * 110}% -10% -10%)` }
            : ({ "--from": from } as React.CSSProperties)
        }
      >
        {number}
      </span>
    </span>
  );
}

/** The number of a step in a small frame, solid once that step is reached. */
export function StepMark({ number, reached }: { number: number; reached: boolean }) {
  return (
    <span
      className={`wide grid h-6 min-w-7 shrink-0 place-items-center rounded-lg border-2 px-1 text-xs leading-none ${
        reached ? "border-accent bg-accent text-background" : "border-ink bg-background text-ink"
      }`}
    >
      {number}
    </span>
  );
}
