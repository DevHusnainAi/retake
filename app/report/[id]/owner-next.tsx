import Link from "next/link";
import light from "@/app/light/light.module.css";
import css from "@/app/r/[token]/watch.module.css";
import { STATUS_WORDS } from "@/lib/report-rules";
import type { Recording, Report } from "@/lib/types";
import { LinkSwitch } from "./link-switch";

export type Verdict = NonNullable<Recording["verdict"]>;

/** What waits for the people of a video: a result, the newest retake, a new recording, or the link. */
export type Waits = "result" | "newest" | "retake" | "link";

/** The one thing to do next, above the comments. When nothing waits, that is "Copy link" in the top bar. */
export function OwnerNext({
  waits,
  report,
  open,
  saving,
  failed,
  onJudge,
  onNewest,
}: {
  waits: Waits;
  report: Report;
  /** The retake on the screen. */
  open: Recording | undefined;
  saving: boolean;
  /** The result was not saved. */
  failed: boolean;
  onJudge(verdict: Verdict): void;
  onNewest(): void;
}) {
  if (waits === "result") {
    return (
      <Card title="Is this one better?" about="Watch both, then choose." problem={failed}>
        <button type="button" className={light.solid} disabled={saving} onClick={() => onJudge("fixed")}>
          {"Yes, it's done"}
        </button>
        <button type="button" className={light.quiet} disabled={saving} onClick={() => onJudge("still_broken")}>
          Not yet
        </button>
      </Card>
    );
  }
  if (waits === "newest") {
    return (
      <Card title="This is an older retake" about={`Its result: ${STATUS_WORDS[open!.verdict!]}.`}>
        <button type="button" className={light.solid} onClick={onNewest}>
          See the newest retake
        </button>
      </Card>
    );
  }
  if (waits === "retake") {
    return (
      <Card title="Something has changed" about="Record it again to see both.">
        <Link href={`/report/${report.id}/retake`} className={light.solid}>
          Record a retake
        </Link>
      </Card>
    );
  }
  return (
    <Card title="The link is off" about={`Only ${report.workspaceId ? "your workspace" : "you"} can open this video.`}>
      {report.canManage && <LinkSwitch report={report} className={light.solid} />}
    </Card>
  );
}

const Card = ({ title, about, problem, children }: {
  title: string;
  about: string;
  problem?: boolean;
  /** The buttons, the main one first. */
  children: React.ReactNode;
}) => (
  <section aria-label="Next step" className={css.ask}>
    <div role="status">
      <h2>{title}</h2>
      <p>{about}</p>
    </div>
    <div>{children}</div>
    {problem && <p role="alert">{NOT_SAVED}</p>}
  </section>
);

export const NOT_SAVED = "The result was not saved. Try again.";
