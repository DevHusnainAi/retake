import Link from "next/link";
import { NextRow } from "@/app/report/[id]/next-row";
import { CAPTION } from "@/lib/example";
import type { Status } from "@/lib/report-rules";
import type { Story } from "@/lib/story";

/** The one thing that someone with the link does next. */
export function DevNext({
  status,
  newest,
  isExample,
  failed,
  onFix,
}: {
  status: Status;
  /** The newest retake. */
  newest: Story["retakes"][number] | undefined;
  isExample: boolean;
  /** The press was not sent. */
  failed: boolean;
  onFix(): void;
}) {
  if (isExample) {
    return (
      <NextRow label="Next step" title="Now show one of yours" about={CAPTION}>
        <Link href="/record" className="btn btn-primary btn-big">
          Record a video
        </Link>
      </NextRow>
    );
  }
  if (status === "fixed") {
    return <NextRow label="Result" title="Fixed" at={newest?.verdictAt} about="The retake shows it." />;
  }
  // Also when "I fixed it" was pressed before it: now the result is the next thing to happen.
  if (newest && !newest.verdict) {
    return <NextRow label="Next step" title="There is a new recording" about="The result comes next." />;
  }
  if (status === "fix_in") {
    return <NextRow label="Your fix" title="Thank you" about="The result will be on this same link." />;
  }
  return (
    <NextRow
      label="Your fix"
      title={status === "still_broken" ? "Not fixed yet" : "Did you fix it?"}
      about={`Press the button when your ${status === "still_broken" ? "next " : ""}fix is live.`}
      problem={failed && "That was not sent. Check your connection and try again."}
    >
      <button type="button" className="btn btn-primary btn-big" onClick={onFix}>
        I fixed it
      </button>
    </NextRow>
  );
}
