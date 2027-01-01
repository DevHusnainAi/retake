import { STATUS_TEXT, type Status } from "@/lib/report-rules";

// The logo, the status, and what fills in with the accent color: the big number and the step markers.

export function Logo() {
  return (
    <svg viewBox="0 0 20 20" className="size-6 shrink-0" aria-hidden="true">
      <rect x="2" y="2" width="10" height="10" rx="2.5" className="fill-none stroke-ink" strokeWidth="1.75" />
      <rect x="8" y="8" width="10" height="10" rx="2.5" className="fill-accent" />
    </svg>
  );
}

const PILL: Record<Status, string> = {
  open: "border-open/35 bg-open/10 text-open",
  fix_in: "border-accent/50 bg-accent/15 text-claimed",
  still_broken: "border-broken/35 bg-broken/10 text-broken",
  fixed: "border-accent",
};

/** A dot, a color and always the word. `fills` plays "Fixed" filling in. */
export function StatusPill({ status, fills = false }: { status: Status; fills?: boolean }) {
  return (
    <p
      className={`relative isolate flex h-6 w-max shrink-0 items-center gap-1.5 overflow-hidden rounded-full border px-2.5 text-xs font-semibold whitespace-nowrap ${PILL[status]}`}
    >
      {status === "fixed" && <span className={`absolute inset-0 -z-10 bg-accent ${fills ? "fills" : ""}`} />}
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {STATUS_TEXT[status]}
    </p>
  );
}

/** The first letter of someone's name, for a round mark. */
export const Initial = ({ name }: { name: string }) => <span aria-hidden="true">{[...name][0].toUpperCase()}</span>;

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
      className={`grid h-5 min-w-5 shrink-0 place-items-center rounded-md px-1 text-xs leading-none font-semibold ${
        reached ? "bg-accent" : "bg-raised"
      }`}
    >
      {number}
    </span>
  );
}
