import { Portrait } from "@/app/light/frame";
import { colored, colorsOf } from "@/app/r/[token]/people";
import type { Commenter } from "@/lib/library-rules";
import styles from "./card.module.css";

const MOST = 4;

/** Who commented. Each in the color that they have beside the video. */
export function Faces({ people }: { people: Commenter[] }) {
  const hues = colorsOf(people.map(({ name }, i) => ({ name, createdAt: i })));
  const more = people.length - MOST;
  return (
    <p className={styles.faces}>
      <span className="sr-only">Comments from {people.map(({ name, agent }) => (agent ? `${name} (AI)` : name)).join(", ")}</span>
      {people.slice(0, MOST).map(({ name, agent }) => (
        <span key={name} aria-hidden="true" title={name} className={styles.face} style={colored(hues.get(name)!)}>
          <Portrait name={name} agent={agent} />
        </span>
      ))}
      {more > 0 && <span aria-hidden="true">+{more}</span>}
    </p>
  );
}
