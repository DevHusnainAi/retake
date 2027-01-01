"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { portrait } from "./sample-data";
import css from "./home.module.css";

/** In minutes of the day. */
const time = () => new Date().getHours() * 60 + new Date().getMinutes();
const DUSK = 18 * 60 + 45;
const written = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

function tick(changed: () => void) {
  const timer = setInterval(changed, 1000);
  return () => clearInterval(timer);
}

/** What the sky looks like at this time of the day. */
function skyAt(minutes: number) {
  if (minutes < 5 * 60) return "night";
  if (minutes < 9 * 60) return "dawn";
  if (minutes < 17 * 60) return "noon";
  if (minutes < 20.5 * 60) return "dusk";
  return "night";
}

/** The end of the page, under the sky of the person who is reading, until they drag the sun. The server does not know their time, and says dusk. */
export function Turn({ links }: { links: string[][] }) {
  const now = useSyncExternalStore(tick, time, () => null);
  const [moved, setMoved] = useState<number | null>(null);
  const at = moved ?? now ?? DUSK;
  return (
    <section className={css.turn} data-time={skyAt(at)}>
      <div className={css.sky} aria-hidden="true">
        <i className={css.stars} />
        <i className={css.far} data-drift="0.008" />
      </div>
      <h2>Your turn.</h2>
      <Link href="/record" className={css.sunButton}>
        <span>Record</span>
      </Link>
      <b className={css.wordmark} data-drift="-0.009" aria-hidden="true">
        Retake
      </b>
      <i className={css.near} data-drift="0.022" aria-hidden="true" />
      <footer className={css.foot} data-moved={moved === null ? undefined : ""}>
        <input
          type="range"
          max={24 * 60 - 1}
          value={at}
          onChange={(event) => setMoved(Number(event.target.value))}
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
              {moved === null ? `Your sky right now. Drag the ${skyAt(at) === "night" ? "moon" : "sun"}.` : <button onClick={() => setMoved(null)}>Back to now</button>}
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
          {/* eslint-disable-next-line @next/next/no-img-element -- one fixed size, already small */}
          <img src={portrait("Husnain")} width={128} height={128} alt="" />
        </span>
      </footer>
    </section>
  );
}
