import { STATUS_WORDS, type Status } from "@/lib/report-rules";

// The logo, the status, and what fills in with the accent color: the big number and the step markers.

/** The second take in front of the first: a sun, and what it leaves of the one behind it is a moon. */
export const Logo = () => (
  <svg viewBox="5 5 54 54" className="size-6 shrink-0" aria-hidden="true">
    {/* The first circle without a slightly bigger second one. */}
    <path d="M16.71 21.9A19 19 0 1 0 42.1 47.29 22.5 22.5 0 0 1 16.71 21.9z" fill="currentColor" />
    <circle cx="39" cy="25" r="19" fill="#ff7038" />
  </svg>
);

const PILL: Record<Status, string> = {
  open: "border-open/35 bg-open/10 text-open",
  fix_in: "border-claimed/35 bg-claimed/10 text-claimed",
  still_broken: "border-broken/35 bg-broken/10 text-broken",
  fixed: "border-accent text-white",
};

/** A dot, a color and always the word. `fills` plays "Done" filling in. */
export function StatusPill({ status, fills = false }: { status: Status; fills?: boolean }) {
  return (
    <p
      className={`relative isolate flex h-6 w-max shrink-0 items-center gap-1.5 overflow-hidden rounded-full border px-2.5 text-xs font-semibold whitespace-nowrap ${PILL[status]}`}
    >
      {status === "fixed" && <span className={`absolute inset-0 -z-10 bg-accent ${fills ? "fills" : ""}`} />}
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {STATUS_WORDS[status]}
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
        reached ? "bg-accent text-white" : "bg-raised"
      }`}
    >
      {number}
    </span>
  );
}
