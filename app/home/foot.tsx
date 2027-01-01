import Link from "next/link";
import css from "./foot.module.css";
import { Person } from "./pictures";

const written = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** The last line of the page: the time, with a sun to drag through the day, and the links. Times are in minutes of the day. */
export const Foot = ({
  at,
  now,
  isNight,
  moved,
  onMove,
  links,
}: {
  /** The time that the sky shows. */
  at: number;
  /** Null until the time of the person who is reading is known. */
  now: number | null;
  isNight: boolean;
  /** They dragged the sun. */
  moved: boolean;
  /** With null it is the time of now again. */
  onMove(to: number | null): void;
  links: string[][];
}) => (
  <footer className={css.foot} data-moved={moved ? "" : undefined}>
    <input
      type="range"
      max={24 * 60 - 1}
      value={at}
      onChange={(event) => onMove(Number(event.target.value))}
      aria-label="Time of the day"
      aria-valuetext={written(at)}
    />
    <output style={{ "--sun-at": at / (24 * 60 - 1) } as React.CSSProperties} aria-hidden="true">
      {written(at)}
    </output>
    <p>
      {now !== null && (
        <>
          <b>{written(at)}</b>{" "}
          {moved ? <button onClick={() => onMove(null)}>Back to now</button> : `Your sky right now. Drag the ${isNight ? "moon" : "sun"}.`}
        </>
      )}
    </p>
    <nav aria-label="End of the page">
      {links.map(([label, to]) => (
        <a key={to} href={to}>
          {label}
        </a>
      ))}
      <Link href="/sign-in">Sign in</Link>
    </nav>
    <span>
      Made by Husnain
      <Person name="Husnain" />
    </span>
  </footer>
);
