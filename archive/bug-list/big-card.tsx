import Link from "next/link";
import { CopyLink } from "@/app/report/[id]/share";
import { EXAMPLE } from "@/lib/example";
import type { Bug } from "@/lib/library-rules";
import { setOpened } from "@/lib/opened";
import { BugState, State } from "./bug-card";
import styles from "./library.module.css";
import { Take } from "./take";

/** A long list ends with how many more there are. */
const MOST_STEPS = 5;

function Big({
  title,
  steps,
  state,
  madeBy,
  children,
  ...link
}: {
  title: string;
  steps: string[];
  state: React.ReactNode;
  madeBy?: string | null;
  /** The buttons. */
  children: React.ReactNode;
} & Pick<React.ComponentProps<typeof Link>, "href" | "onNavigate"> & { picture: React.ReactNode }) {
  const { picture, ...to } = link;
  const shown = steps.length > MOST_STEPS ? steps.slice(0, MOST_STEPS - 1) : steps;
  return (
    <article className={`${styles.big} ${styles.in}`}>
      <Link {...to} aria-label={`Open: ${title}`}>
        {picture}
      </Link>
      <div className={styles.say}>
        <p className="flex w-full items-center justify-between gap-3">
          {state}
          {madeBy && <span className="truncate text-sm text-muted">{madeBy}</span>}
        </p>
        <h2 className="line-clamp-3 wrap-anywhere">{title}</h2>
        <ol>
          {shown.map((step, i) => (
            <li key={i}>
              <span className="mono">{i + 1}</span>
              <span className="line-clamp-2 wrap-anywhere">{step}</span>
            </li>
          ))}
          {shown.length < steps.length && <li>and {steps.length - shown.length} more</li>}
        </ol>
        <div className={styles.actions}>{children}</div>
      </div>
    </article>
  );
}

/** The one to look at now, with what to do about it. */
export function BigCard({ bug }: { bug: Bug }) {
  const href = `/report/${bug.id}`;
  const open = () => setOpened(bug);
  return (
    <Big
      href={href}
      onNavigate={open}
      picture={<Take before={bug.before} after={bug.after} now />}
      state={<BugState bug={bug} big />}
      title={bug.title}
      steps={bug.steps}
      madeBy={bug.madeBy}
    >
      {bug.need === "retake" ? (
        <Link href={`${href}/retake`} className="btn btn-primary btn-big flex-1">
          Record a retake
        </Link>
      ) : (
        <Link
          href={href}
          onNavigate={open}
          className={`btn btn-big ${bug.need ? "btn-primary flex-1" : "btn-secondary"}`}
        >
          {bug.need ? "Is it fixed?" : bug.after ? "Watch both" : "Open the video"}
        </Link>
      )}
      {bug.link && <CopyLink key={bug.id} token={bug.link} look="second" />}
    </Big>
  );
}

/** For someone who has no bugs yet. */
export const ExampleCard = () => (
  <Big
    href={`/r/${EXAMPLE}`}
    picture={<Take before="/landing/before-big.webp" after={{ still: "/landing/after-big.webp" }} now />}
    state={<State>An example</State>}
    title="Adding a guest turns the total into $NaN"
    steps={["Pick the weekend", "Add a guest", "Look at the total"]}
  >
    <Link href={`/r/${EXAMPLE}`} className="btn btn-secondary btn-big">
      Open the example
    </Link>
  </Big>
);
