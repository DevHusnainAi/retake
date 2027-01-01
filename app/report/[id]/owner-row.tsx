import Link from "next/link";
import light from "@/app/light/light.module.css";
import { CopyForAi } from "@/app/r/[token]/copy-for-ai";
import css from "@/app/r/[token]/watch.module.css";
import type { BugForAi } from "@/lib/for-ai";
import { STATUS_WORDS } from "@/lib/report-rules";
import type { Recording, Report } from "@/lib/types";
import { NOT_SAVED, type Verdict, type Waits } from "./owner-next";

/** The quiet row below the video: everything that is not the next thing to do. */
export function OwnerRow({
  report,
  forAi,
  open,
  waits,
  saving,
  failed,
  onJudge,
  children,
}: {
  report: Report;
  /** Missing for a plain video. */
  forAi: BugForAi | false;
  /** The retake on the screen. */
  open: Recording | undefined;
  waits: Waits | null;
  saving: boolean;
  /** The result was not saved. */
  failed: boolean;
  onJudge(verdict: Verdict): void;
  /** At the start of the row. */
  children: React.ReactNode;
}) {
  const other = open?.verdict && (open.verdict === "fixed" ? "still_broken" : "fixed");
  const canRecord = (waits === null || waits === "link") && open?.verdict !== "fixed";
  return (
    <section aria-label="More about this video" className={css.next}>
      {children}
      {forAi && <CopyForAi bug={forAi} token={report.linkOn ? report.shareToken : null} />}
      {other && (
        <button type="button" className={light.quiet} disabled={saving} onClick={() => onJudge(other)}>
          Change to {STATUS_WORDS[other].toLowerCase()}
        </button>
      )}
      {canRecord && (
        <Link href={`/report/${report.id}/retake`} className={light.quiet}>
          Record a retake
        </Link>
      )}
      {failed && other && <p role="alert">{NOT_SAVED}</p>}
    </section>
  );
}
