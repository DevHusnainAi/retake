import Link from "next/link";
import { FixedAnswer } from "@/app/report/[id]/answer";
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
      <NextRow label="Next step" text={`${CAPTION} Now show one of yours.`}>
        <Link href="/record" className="btn btn-primary btn-big">
          Record a bug
        </Link>
      </NextRow>
    );
  }
  if (status === "fixed") return <NextRow label="Result" text={<FixedAnswer at={newest?.verdictAt} />} />;
  // Also when "I fixed it" was pressed before it: now the result is the next thing to happen.
  if (newest && !newest.verdict) {
    return <NextRow label="Next step" text="There is a new recording. The result comes next." />;
  }
  if (status === "fix_in") {
    return (
      <NextRow
        label="Your fix"
        text={
          <p>
            <strong className="font-semibold">Thank you.</strong> The result will be on this same link.
          </p>
        }
      />
    );
  }
  return (
    <NextRow
      label="Your fix"
      text={
        status === "still_broken"
          ? "Not fixed yet. Press the button when your next fix is live."
          : "Press the button when your fix is live."
      }
      problem={failed && "That was not sent. Check your connection and try again."}
    >
      <button type="button" className="btn btn-primary btn-big md:min-w-40" onClick={onFix}>
        I fixed it
      </button>
    </NextRow>
  );
}
