import { Icon, type IconName } from "@/app/icons";
import { Person } from "@/app/home/pictures";
import { Proof } from "./proof";
import styles from "./reasons.module.css";

const REASONS: [IconName, string][] = [
  ["videos", "Open your videos on any device"],
  ["link", "One link for before and after"],
  ["people", "Nobody needs an account to watch"],
];

/** Beside the form for a new account: the sample of the home page with its before and after, and why to have an account. */
export const Reasons = () => (
  <section aria-label="What you get" className={styles.reasons}>
    <div className={styles.sample}>
      <Proof />
      <p>
        <Person name="Priya" />
        <span>
          Priya <em>0:12</em>
        </span>
        Much easier to read now.
      </p>
    </div>
    <ul>
      {REASONS.map(([icon, text]) => (
        <li key={text}>
          <Icon name={icon} />
          {text}
        </li>
      ))}
    </ul>
    <small>The video is a sample.</small>
  </section>
);
