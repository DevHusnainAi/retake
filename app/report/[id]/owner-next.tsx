import Link from "next/link";
import { STATUS_TEXT, type Status } from "@/lib/report-rules";
import type { Recording, Report } from "@/lib/types";
import { FixedAnswer } from "./answer";
import { LinkSwitch } from "./link-switch";
import { NextRow } from "./next-row";
import { CopyLink } from "./share";

export type Verdict = NonNullable<Recording["verdict"]>;

/** The one thing that whoever made the bug, or their team, does next. */
export function OwnerNext({
  report,
  status,
  open,
  isNewest,
  saving,
  failed,
  onJudge,
  onNewest,
}: {
  report: Report;
  status: Status;
  /** The retake on the screen. */
  open: Recording | undefined;
  isNewest: boolean;
  saving: boolean;
  /** The result was not saved. */
  failed: boolean;
  onJudge(verdict: Verdict): void;
  onNewest(): void;
}) {
  const problem = failed && "The result was not saved. Try again.";
  const change = (to: Verdict) => (
    <button type="button" className="link text-sm text-muted" disabled={saving} onClick={() => onJudge(to)}>
      Change to {STATUS_TEXT[to].toLowerCase()}
    </button>
  );
  const recordRetake = (
    <Link href={`/report/${report.id}/retake`} className="link text-sm text-muted">
      Record a retake
    </Link>
  );
  const share = report.linkOn ? (
    <CopyLink report={report} primary />
  ) : (
    report.canManage && <LinkSwitch report={report} className="btn btn-primary btn-big" />
  );

  if (open && !open.verdict) {
    return (
      <NextRow label="Result" text={<h2 className="text-lg font-semibold">Is it fixed?</h2>} problem={problem}>
        {(["fixed", "still_broken"] as const).map((verdict) => (
          <button
            key={verdict}
            type="button"
            className={`btn btn-big md:min-w-40 ${verdict === "fixed" ? "btn-primary" : "btn-secondary"}`}
            disabled={saving}
            onClick={() => onJudge(verdict)}
          >
            {STATUS_TEXT[verdict]}
          </button>
        ))}
      </NextRow>
    );
  }
  if (open && !isNewest) {
    return (
      <NextRow label="Result" text={`An older retake: ${STATUS_TEXT[open.verdict!].toLowerCase()}.`} problem={problem}>
        <button type="button" className="btn btn-primary btn-big" onClick={onNewest}>
          See the newest retake
        </button>
        {change(open.verdict === "fixed" ? "still_broken" : "fixed")}
      </NextRow>
    );
  }
  if (status === "fix_in") {
    return (
      <NextRow label="Next step" text="The fix is in. Record the same steps to check it.">
        <Link href={`/report/${report.id}/retake`} className="btn btn-primary btn-big">
          Record a retake
        </Link>
      </NextRow>
    );
  }
  if (status === "fixed") {
    return (
      <NextRow label="Result" text={<FixedAnswer at={open?.verdictAt} />} problem={problem}>
        {share}
        {change("still_broken")}
      </NextRow>
    );
  }
  return (
    <NextRow
      label={open ? "Result" : "Next step"}
      problem={problem}
      text={
        !report.linkOn
          ? "The link is off, so nobody else can open this bug."
          : open
            ? "Still broken. Send the link to whoever can fix it."
            : "Send the link to whoever can fix this."
      }
    >
      {share}
      {recordRetake}
      {open && change("fixed")}
    </NextRow>
  );
}
