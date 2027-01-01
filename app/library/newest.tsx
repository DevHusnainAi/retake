import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Portrait } from "@/app/light/frame";
import { Grows } from "@/app/light/grows";
import light from "@/app/light/light.module.css";
import { colored, colorsOf } from "@/app/r/[token]/people";
import { CopyLink } from "@/app/r/[token]/copy-link";
import type { Bug } from "@/lib/library-rules";
import { setOpened } from "@/lib/opened";
import { formatTime } from "@/lib/steps";
import { watchedBy } from "@/lib/watch-words";
import card from "./card.module.css";
import styles from "./newest.module.css";
import { Take } from "./take";

/** The newest video, large: what was said about it, and the one thing to do. */
export function Newest({ bug, me }: { bug: Bug; /** Their name, as their comments have it. */ me?: string }) {
  const open = { href: `/report/${bug.id}`, onNavigate: () => setOpened(bug) };
  const [last] = bug.latest;
  // As on the card and beside the video.
  const hues = colorsOf(bug.people.map(({ name }, i) => ({ name, createdAt: i })));
  const answers = last && (last.agent !== null || last.name !== me);
  return (
    <article className={styles.newest} aria-label="Your newest video">
      <Link {...open} className={styles.picture} aria-label={`Watch ${bug.title}`}>
        <Grows id={bug.id}>
          <Take before={bug.before} after={bug.after} time={formatTime(bug.duration)} large />
        </Grows>
      </Link>
      <div className={styles.words}>
        <p className={styles.over}>
          {/* In a workspace it can be someone else's. */}
          {bug.madeBy ? <>Newest video · <span dir="auto">{bug.madeBy}</span></> : "Your newest video"}
          {bug.watched > 0 && ` · ${watchedBy(bug.watched)}`}
        </p>
        <h2 className="line-clamp-2 wrap-anywhere">{bug.title}</h2>
        {last ? (
          <ul className={styles.said}>
            {bug.latest.map(({ name, agent, text, at }) => (
              <li key={`${at}${name}`}>
                <span aria-hidden="true" className={card.face} style={colored(hues.get(name)!)}>
                  <Portrait name={name || "Guest"} agent={agent} />
                </span>
                <div>
                  <p>
                    <b dir="auto">{name || "Guest"}</b>
                    {agent !== null && " · AI"} <Ago ms={at} />
                  </p>
                  <p dir="auto" className="line-clamp-2 wrap-anywhere">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.none}>No comments yet.</p>
        )}
        <div className={styles.acts}>
          <Link {...open} className={`${light.solid} ${styles.main}`}>
            <span className="truncate">{answers ? `Answer ${last.name || "Guest"}` : "Watch"}</span>
          </Link>
          {bug.link && <CopyLink token={bug.link} look="quiet" />}
        </div>
      </div>
    </article>
  );
}

const UNITS = [["day", 86_400_000], ["hour", 3_600_000], ["minute", 60_000]] as const;

function ago(ms: number) {
  const past = Date.now() - ms;
  const found = UNITS.find(([, size]) => past >= size);
  if (!found) return "just now";
  const [unit, size] = found;
  return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(-Math.floor(past / size), unit);
}

/** How long ago, which only the browser knows. */
function Ago({ ms }: { ms: number }) {
  const text = useSyncExternalStore(() => () => {}, () => ago(ms), () => "");
  return <time dateTime={new Date(ms).toISOString()}>{text}</time>;
}
