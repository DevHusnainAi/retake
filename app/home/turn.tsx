"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { skyAt } from "@/lib/sky";
import { Foot } from "./foot";
import sky from "./sky.module.css";
import css from "./turn.module.css";

/** In minutes of the day. */
const time = () => new Date().getHours() * 60 + new Date().getMinutes();
const DUSK = 18 * 60 + 45;

function tick(changed: () => void) {
  const timer = setInterval(changed, 1000);
  return () => clearInterval(timer);
}

/** The end of the page, under the sky of the person who is reading, until they drag the sun. The server does not know their time, and says dusk. */
export function Turn({ links }: { links: string[][] }) {
  const now = useSyncExternalStore(tick, time, () => null);
  const [moved, setMoved] = useState<number | null>(null);
  const at = moved ?? now ?? DUSK;
  const light = skyAt(at);
  return (
    <section className={`${sky.air} ${css.turn}`} data-time={light}>
      <div className={sky.sky} aria-hidden="true">
        {light === "night" && <i className={sky.stars} />}
        <i className={`${sky.far} ${css.cloud}`} data-drift="0.008" />
      </div>
      <h2>Your turn.</h2>
      <Link href="/record" className={css.sunButton}>
        <span>Record</span>
      </Link>
      <b className={css.wordmark} data-drift="-0.009" aria-hidden="true">
        Retake
      </b>
      <i className={`${sky.near} ${css.cloud}`} data-drift="0.022" aria-hidden="true" />
      <Foot at={at} now={now} isNight={light === "night"} moved={moved !== null} onMove={setMoved} links={links} />
    </section>
  );
}
