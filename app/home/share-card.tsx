"use client";

import { useEffect, useRef, useState } from "react";
import { Take } from "../library/take";
import { useSeen, useStill } from "./motion";
import { Picture } from "./picture";
import { Card } from "./reveal";
import styles from "./home.module.css";

const [OPEN, PRESS, SENT, RETAKE] = [0, 1, 2, 3];
/** The three moments. The second one has two beats: the press, and what it changes. */
const LINES = [
  { line: "The bug is open", beats: [OPEN] },
  { line: "They press “I fixed it”", beats: [PRESS, SENT] },
  { line: "You record the retake", beats: [RETAKE] },
];
const PRESSING = 700;
const MOMENT = 2500;
const REST = 2000;
const PHONE = [780, 1688] as const;

/** The developer's phone. It plays by itself, and the lines beside it choose its moment. The words are the children. */
export function ShareCard({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const seen = useSeen(box, { threshold: 0.4 });
  const still = useStill();
  const [beat, setBeat] = useState(OPEN);
  const [over, setOver] = useState(false);
  const [focused, setFocused] = useState(false);
  /** The mouse or the focus just left, so the next moment waits a little less. */
  const [left, setLeft] = useState(false);
  const plays = seen && !still && !over && !focused;

  useEffect(() => {
    // A press always ends, also under the mouse.
    if (beat !== PRESS && !plays) return;
    const wait = beat === PRESS ? PRESSING : left ? REST : beat === SENT ? MOMENT - PRESSING : MOMENT;
    const timer = setTimeout(() => {
      setBeat((beat + 1) % 4);
      if (beat !== PRESS) setLeft(false);
    }, wait);
    return () => clearTimeout(timer);
  }, [beat, plays, left]);

  const show = ([first, last = first]: number[]) => setBeat(still ? last : first);

  /** From the third line to the picture the mouse crosses the other two, so there it has to rest on them.
   *  Longer on its way to the right, where the picture is. */
  const resting = useRef<ReturnType<typeof setTimeout>>(undefined);
  function point({ pointerType, movementX, movementY }: React.PointerEvent, beats: number[]) {
    clearTimeout(resting.current);
    if (pointerType !== "mouse" || beats.includes(beat)) return;
    if (beat !== RETAKE) return show(beats);
    resting.current = setTimeout(() => show(beats), movementX * 4 > Math.abs(movementY) ? 500 : 100);
  }

  /** The phone and the glow turn to the mouse: --turn-x and --turn-y, together never longer than 1. */
  function turn({ pointerType, currentTarget, clientX, clientY }: React.PointerEvent<HTMLElement>) {
    if (still || pointerType !== "mouse") return;
    const { left, top, width, height } = currentTarget.getBoundingClientRect();
    const [x, y] = [((clientX - left) / width) * 2 - 1, ((clientY - top) / height) * 2 - 1];
    const far = Math.max(1, Math.hypot(x, y));
    currentTarget.style.setProperty("--turn-x", `${x / far}`);
    currentTarget.style.setProperty("--turn-y", `${y / far}`);
  }

  return (
    <Card as="article">
      <div
        ref={box}
        className={`${styles.split} ${beat === PRESS ? styles.pressing : ""} ${beat >= SENT ? styles.sent : ""} ${beat === RETAKE ? styles.retaken : ""}`}
        onPointerEnter={() => setOver(true)}
        onPointerMove={(event) => {
          // Again, because the mouse can be here before the page is ready.
          setOver(true);
          turn(event);
        }}
        onPointerLeave={({ currentTarget }) => {
          setOver(false);
          setLeft(true);
          currentTarget.style.removeProperty("--turn-x");
          currentTarget.style.removeProperty("--turn-y");
        }}
        onFocus={({ target }) => setFocused(target.matches(":focus-visible"))}
        onBlur={() => {
          setFocused(false);
          setLeft(true);
        }}
      >
        <div className={styles.text}>
          {children}
          <ul className={styles.flow}>
            {LINES.map(({ line, beats }) => (
              <li key={line}>
                <button
                  type="button"
                  aria-pressed={beats.includes(beat)}
                  onPointerEnter={(event) => point(event, beats)}
                  onPointerMove={(event) => point(event, beats)}
                  onPointerLeave={() => clearTimeout(resting.current)}
                  onClick={() => show(beats)}
                >
                  <span>{line}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className={styles.phone}>
          <div>
            <Picture name="phone1" size={PHONE} alt="A bug on a phone, with an I fixed it button" />
            <Picture name="phone2" size={PHONE} />
            <span className={styles.finger} />
            <span className={styles.proof}>
              <Take before="/landing/recipes-broken.webp" after={{ still: "/landing/recipes-fixed.webp" }} />
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
}
