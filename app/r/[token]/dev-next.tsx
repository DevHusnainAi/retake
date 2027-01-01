import Link from "next/link";
import light from "@/app/light/light.module.css";
import { LocalTime } from "@/app/local-time";
import { CAPTION } from "@/lib/example";
import type { BugForAi } from "@/lib/for-ai";
import type { Story } from "@/lib/story";
import { CopyForAi } from "./copy-for-ai";
import css from "./watch.module.css";

type Said = { title: string; about: string; /** When that happened. */ at?: number; canFix?: boolean };

function whatNext(status: BugForAi["status"], newest: Story["retakes"][number] | undefined): Said {
  if (status === "fixed") return { title: "Done", at: newest?.verdictAt, about: "Before and after are in the video." };
  // Also when "I changed it" was pressed before it: now the result is the next thing to happen.
  if (newest && !newest.verdict) return { title: "There is a new recording", about: "The result comes next." };
  if (status === "fix_in") return { title: "Thank you", about: "The result will be on this same link." };
  return status === "still_broken"
    ? { title: "Not yet", about: "Press the button when you have changed it again.", canFix: true }
    : { title: "Did you change it?", about: "Press the button when the new version is ready.", canFix: true };
}

/** The row below the video: what someone with the link does next, and the video as text for their AI. */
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
  const { title, about, at, canFix }: Said = isExample
    ? { title: "Now show one of yours", about: CAPTION }
    : whatNext(bug.status, newest);

  return (
    <section aria-label="Next step" className={css.ask}>
      <div role="status">
        <h2>
          {title} {at !== undefined && <LocalTime ms={at} />}
        </h2>
        <p>{about}</p>
      </div>
      <div>
        <CopyForAi bug={bug} token={token} />
        {isExample ? (
          <Link href="/record" className={light.solid}>
            Record a video
          </Link>
        ) : (
          canFix && (
            <button type="button" className={light.solid} onClick={onFix}>
              I changed it
            </button>
          )
        )}
      </div>
      {failed && <p role="alert">That was not sent. Check your connection and try again.</p>}
    </section>
  );
}
