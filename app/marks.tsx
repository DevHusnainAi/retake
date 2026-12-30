import { STATUS_TEXT, type Status } from "@/lib/report-rules";

// Grey fills in with the accent color: the status, the big number and the step markers.

export function Logo() {
  return (
    <svg viewBox="0 0 28 22" className="h-6 w-7.5 shrink-0" aria-hidden="true">
      <rect x="1.25" y="1.25" width="16" height="12.5" rx="3" className="fill-none stroke-ink" strokeWidth="2.5" />
      <rect x="9" y="7" width="19" height="15" rx="4" className="fill-accent" />
    </svg>
  );
}

/** `fills` plays "Fixed" filling in. */
export function StatusPill({ status, fills = false }: { status: Status; fills?: boolean }) {
  return (
    <p className="relative isolate w-max shrink-0 overflow-hidden rounded-full bg-raised px-2.5 text-sm leading-6 font-semibold whitespace-nowrap">
      {status === "fixed" && <span className={`absolute inset-0 -z-10 bg-accent ${fills ? "fills" : ""}`} />}
      {STATUS_TEXT[status]}
    </p>
  );
}

/** A big grey number with `fill` of it (0 to 1) in the accent color. `from` plays the fill up to full instead. */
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
    <span className="relative inline-block leading-none font-extrabold text-muted tabular-nums">
      {number}
      <span
        aria-hidden="true"
        className={`absolute inset-0 text-accent ${from === undefined ? "" : "fills"} ${className}`}
        style={
          from === undefined
            ? { clipPath: `inset(0 ${100 - fill * 100}% 0 0)` }
            : ({ "--from": from } as React.CSSProperties)
        }
      >
        {number}
      </span>
    </span>
  );
}

/** The number of a step, in the accent color once that step is reached. */
export function StepMark({ number, reached }: { number: number; reached: boolean }) {
  return (
    <span
      className={`grid h-6 min-w-6 shrink-0 place-items-center rounded-md px-1 text-sm leading-none font-bold ${
        reached ? "bg-accent" : "bg-raised"
      }`}
    >
      {number}
    </span>
  );
}
