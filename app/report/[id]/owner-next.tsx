import Link from "next/link";
import { STATUS_TEXT, type Status } from "@/lib/report-rules";
import type { Recording, Report } from "@/lib/types";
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
    <button type="button" className="btn btn-secondary btn-big" disabled={saving} onClick={() => onJudge(to)}>
      Change to {STATUS_TEXT[to].toLowerCase()}
    </button>
  );
  const recordRetake = (
    <Link href={`/report/${report.id}/retake`} className="btn btn-secondary btn-big">
      Record a retake
    </Link>
  );
  const share = report.linkOn ? (
    <CopyLink token={report.shareToken} look="primary" />
  ) : (
    report.canManage && <LinkSwitch report={report} className="btn btn-primary btn-big" />
  );

  if (open && !open.verdict) {
    return (
      <NextRow label="Result" title="Is it fixed?" about="Watch both, then choose." problem={problem}>
        {(["fixed", "still_broken"] as const).map((verdict) => (
          <button
            key={verdict}
            type="button"
            className={`btn btn-big ${verdict === "fixed" ? "btn-primary" : "btn-secondary"}`}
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
      <NextRow
        label="Result"
        title={STATUS_TEXT[open.verdict!]}
        at={open.verdictAt}
        about="This is an older retake."
        problem={problem}
      >
        <button type="button" className="btn btn-primary btn-big" onClick={onNewest}>
          See the newest retake
        </button>
        {change(open.verdict === "fixed" ? "still_broken" : "fixed")}
      </NextRow>
    );
  }
  if (status === "fix_in") {
    return (
      <NextRow label="Next step" title="The fix is in" about="Record the same steps to check it.">
        <Link href={`/report/${report.id}/retake`} className="btn btn-primary btn-big">
          Record a retake
        </Link>
      </NextRow>
    );
  }
  const linkIsOff = `The link is off. Only ${report.workspaceId ? "your workspace" : "you"} can open this bug.`;
  if (status === "fixed") {
    return (
      <NextRow
        label="Result"
        title="Fixed"
        at={open?.verdictAt}
        about={report.linkOn ? "The retake shows it. Send the proof." : linkIsOff}
        problem={problem}
      >
        {share}
        {change("still_broken")}
      </NextRow>
    );
  }
  return (
    <NextRow
      label={open ? "Result" : "Next step"}
      title={open ? "Still broken" : "Send it to whoever can fix this"}
      at={open?.verdictAt}
      about={!report.linkOn ? linkIsOff : open ? "Send the link to whoever can fix it." : "They can watch without an account."}
      problem={problem}
    >
      {share}
      {recordRetake}
      {open && change("fixed")}
    </NextRow>
  );
}
