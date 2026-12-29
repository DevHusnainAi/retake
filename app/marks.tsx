import { STATUS_TEXT, type Status } from "@/lib/report-rules";

// The visual idea: before is a hollow frame, after is the same frame filled in.

export function Logo() {
  return (
    <svg viewBox="0 0 28 22" className="h-5.5 w-7 shrink-0" aria-hidden="true">
      <rect x="1" y="1" width="17" height="13" rx="3" className="fill-none stroke-ink" strokeWidth="2" />
      <rect x="9" y="7" width="19" height="15" rx="4" className="fill-accent" />
    </svg>
  );
}

const LOOK: Record<Status, string> = {
  open: "fill-none stroke-ink",
  fix_in: "fill-accent-tint stroke-accent",
  fixed: "fill-accent stroke-accent",
  still_broken: "fill-none stroke-ink",
};

/** Decorative: always write the status next to it. */
export function StatusMark({ status }: { status: Status }) {
  return (
    <svg viewBox="0 0 20 16" className="mt-1 h-4 w-5 shrink-0" aria-hidden="true">
      <rect x="1" y="1" width="18" height="14" rx="3" strokeWidth="2" className={LOOK[status]} />
    </svg>
  );
}

export function StatusLine({ status, children }: { status: Status; children?: React.ReactNode }) {
  return (
    <p className="flex gap-2 font-medium">
      <StatusMark status={status} />
      <span>
        {STATUS_TEXT[status]}
        {children}
      </span>
    </p>
  );
}
