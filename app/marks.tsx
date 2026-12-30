import { STATUS_TEXT, type Status } from "@/lib/report-rules";

// The logo, the status, and what fills in with the accent color: the big number and the step markers.

export function Logo() {
  return (
    <svg viewBox="0 0 20 20" className="size-5 shrink-0" aria-hidden="true">
      <rect x="2" y="2" width="10" height="10" rx="2.5" className="fill-none stroke-muted" strokeWidth="1.5" />
      <rect x="8" y="8" width="10" height="10" rx="2.5" className="fill-ink" />
    </svg>
  );
}

/** Amber until the bug is fixed. Always next to the word. */
export const StatusDot = ({ status }: { status: Status }) => (
  <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${status === "fixed" ? "bg-accent" : "bg-open"}`} />
);

/** `fills` plays "Fixed" filling in. */
export function StatusPill({ status, fills = false }: { status: Status; fills?: boolean }) {
  return (
    <p className="relative isolate flex h-6 w-max shrink-0 items-center gap-1.5 overflow-hidden rounded-full border border-line bg-raised px-2 text-sm whitespace-nowrap">
      {status === "fixed" && fills && <span className="fills-once absolute inset-0 -z-10 bg-accent" />}
      <StatusDot status={status} />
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
    <span className="relative inline-block leading-none font-bold text-muted tabular-nums">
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
      className={`grid h-5 min-w-5 shrink-0 place-items-center rounded-md px-1 text-sm leading-none font-semibold ${
        reached ? "bg-accent" : "bg-raised"
      }`}
    >
      {number}
    </span>
  );
}
