import Link from "next/link";
import light from "@/app/light/light.module.css";
import { LocalTime } from "@/app/local-time";
import { CAPTION } from "@/lib/example";
import { forAi, type BugForAi } from "@/lib/for-ai";
import type { Story } from "@/lib/story";
import { useCopy } from "@/lib/use-copy";
import css from "./watch.module.css";

type Said = { title: string; about: string; /** When that happened. */ at?: number; canFix?: boolean };

function whatNext(status: BugForAi["status"], newest: Story["retakes"][number] | undefined): Said {
  if (status === "fixed") return { title: "Fixed", at: newest?.verdictAt, about: "The retake shows it." };
  // Also when "I fixed it" was pressed before it: now the result is the next thing to happen.
  if (newest && !newest.verdict) return { title: "There is a new recording", about: "The result comes next." };
  if (status === "fix_in") return { title: "Thank you", about: "The result will be on this same link." };
  return status === "still_broken"
    ? { title: "Not fixed yet", about: "Press the button when your next fix is live.", canFix: true }
    : { title: "Did you fix it?", about: "Press the button when your fix is live.", canFix: true };
}

/** The quiet row below before and after: what someone with the link does next, and the bug as text for their AI. */
export function DevNext({
  token,
  bug,
  newest,
  isExample,
  failed,
  onFix,
}: {
  token: string;
  bug: BugForAi;
  /** The newest retake. */
  newest: Story["retakes"][number] | undefined;
  isExample: boolean;
  /** The press was not sent. */
  failed: boolean;
  onFix(): void;
}) {
  const { state, copy } = useCopy();
  const { title, about, at, canFix }: Said = isExample
    ? { title: "Now show one of yours", about: CAPTION }
    : whatNext(bug.status, newest);
  const problem =
    (failed && "That was not sent. Check your connection and try again.") ||
    (state === "failed" && "Your browser did not let us copy. Try again.");

  return (
    <section aria-label="Next step" className={css.next}>
      <div role="status">
        <b>{title}</b>
        {at !== undefined && <LocalTime ms={at} />}
        <p>{about}</p>
      </div>
      {bug.status !== "fixed" && (
        <button type="button" className={light.quiet} onClick={() => copy(forAi(bug, `${location.origin}/r/${token}`))}>
          <span aria-live="polite">{state === "copied" ? "Copied" : "Copy for AI"}</span>
        </button>
      )}
      {isExample ? (
        <Link href="/record" className={light.solid}>
          Record a video
        </Link>
      ) : (
        canFix && (
          <button type="button" className={light.solid} onClick={onFix}>
            I fixed it
          </button>
        )
      )}
      {problem && <p role="alert">{problem}</p>}
    </section>
  );
}
