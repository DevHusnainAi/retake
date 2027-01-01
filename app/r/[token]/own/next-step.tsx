import Link from "next/link";
import light from "@/app/light/light.module.css";
import css from "@/app/r/[token]/watch.module.css";
import type { Recording, Report } from "@/lib/types";
import { LinkSwitch } from "./link-switch";

export type Verdict = NonNullable<Recording["verdict"]>;

/** What the row below the video is about. */
export type Step = "linkOff" | "earlier" | "result" | "changed" | "notYet" | "done" | "first";

const WORDS: Record<Step, [title: string, about: string]> = {
  linkOff: ["The link is off", "Nobody can open it."],
  earlier: ["This is an earlier recording", "There is a newer one to compare."],
  result: ["Is this one better?", "Drag the line to see before and after."],
  changed: ["Something has changed", "Same link. People see before and after."],
  notYet: ["Not yet? Try once more.", "Same link. People see before and after."],
  done: ["It’s done", "Everyone with the link sees before and after."],
  first: ["Changed something?", "Same link. People see before and after."],
};

/** The row below the video, for whoever made it: one thing to do next. */
export function NextStep({
  step,
  report,
  isMain,
  saving,
  failed,
  onJudge,
  onNewest,
}: {
  step: Step;
  report: Report;
  /** Its button is the main one of the page. */
  isMain: boolean;
  saving: boolean;
  /** The result was not saved. */
  failed: boolean;
  onJudge(verdict: Verdict): void;
  onNewest(): void;
}) {
  const [title, about] = WORDS[step];
  const main = isMain ? light.solid : light.quiet;
  const judge = (verdict: Verdict, words: string, look: string) => (
    <button type="button" className={look} disabled={saving} onClick={() => onJudge(verdict)}>
      {words}
    </button>
  );
  return (
    <section aria-label="Next step" className={css.ask} data-next>
      <div role="status">
        <h2>{title}</h2>
        <p>{step === "linkOff" && report.workspaceId ? "Only your workspace can open it." : about}</p>
      </div>
      <div>
        {step === "linkOff" && report.canManage && <LinkSwitch report={report} className={main} />}
        {step === "earlier" && (
          <button type="button" className={main} onClick={onNewest}>
            See the newest
          </button>
        )}
        {step === "result" && judge("still_broken", "Not yet", light.quiet)}
        {step === "result" && judge("fixed", "Yes, it’s done", main)}
        {step === "done" && judge("still_broken", "Not yet", light.quiet)}
        {step === "notYet" && judge("fixed", "It’s done", light.quiet)}
        {step !== "linkOff" && step !== "earlier" && (
          <Link href={`/report/${report.id}/retake`} className={step === "result" || step === "done" ? light.quiet : main}>
            Record again
          </Link>
        )}
      </div>
      {failed && <p role="alert">That was not saved. Try again.</p>}
    </section>
  );
}
