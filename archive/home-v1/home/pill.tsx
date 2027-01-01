"use client";

import { useEffect, useState } from "react";
import { useStill } from "./motion";
import styles from "./home.module.css";

const LIFE = [
  ["Open until a retake proves it", "#f5a524"],
  ["The fix is in. Time for a retake", "#8fabff"],
  ["Fixed, and anyone can see it", "#2b5bff"],
] as const;

/** The life of a bug, one line at a time. */
export function Pill() {
  const still = useStill();
  /** The dot goes first, and the words follow when they have faded out. */
  const [dot, setDot] = useState(0);
  const [words, setWords] = useState(0);

  useEffect(() => {
    if (still) return;
    const timer = setInterval(() => {
      if (!document.hidden) setDot((dot) => (dot + 1) % LIFE.length);
    }, 3600);
    return () => clearInterval(timer);
  }, [still]);
  useEffect(() => {
    const timer = setTimeout(() => setWords(dot), 260);
    return () => clearTimeout(timer);
  }, [dot]);

  return (
    <div className={`${styles.pill} ${dot === words ? "" : styles.changing}`}>
      <i style={{ background: LIFE[dot][1] }} />
      <span>{LIFE[words][0]}</span>
    </div>
  );
}
