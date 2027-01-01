"use client";

import { useRef, useState } from "react";
import { useSeen } from "./motion";
import styles from "./home.module.css";

/** The name, half Before and half After. The line between them follows the pointer. */
export function BigWord() {
  const word = useRef<HTMLDivElement>(null);
  const seen = useSeen(word, { threshold: 0.35, once: true });
  const [held, setHeld] = useState(false);

  function drag({ currentTarget, clientX }: React.PointerEvent<HTMLElement>) {
    const { left, width } = currentTarget.getBoundingClientRect();
    setHeld(true);
    currentTarget.style.setProperty("--split", String(Math.max(0, Math.min(100, ((clientX - left) / width) * 100))));
  }

  return (
    <div
      ref={word}
      aria-hidden="true"
      className={`${styles.word} ${seen ? styles.in : ""} ${held ? styles.held : ""}`}
      onPointerDown={drag}
      onPointerMove={drag}
      onPointerLeave={({ currentTarget }) => {
        setHeld(false);
        currentTarget.style.removeProperty("--split");
      }}
    >
      <b>Retake</b>
      <b className={styles.wordAfter}>Retake</b>
      <i />
    </div>
  );
}
