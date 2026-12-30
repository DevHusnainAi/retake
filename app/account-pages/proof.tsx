"use client";

import { useRef } from "react";
import styles from "./proof.module.css";

/** The same page before and after a fix, with a line to drag across it. It moves once by itself, in CSS. */
export function Proof() {
  const box = useRef<HTMLDivElement>(null);
  const range = useRef<HTMLInputElement>(null);

  function show(percent: number) {
    const { style, classList, dataset } = box.current!;
    classList.add(styles.yours);
    style.setProperty("--proof-cut", `${percent}%`);
    dataset.near = percent < 14 ? "before" : percent > 86 ? "after" : "";
  }

  function drag(event: React.PointerEvent) {
    const { left, width } = box.current!.getBoundingClientRect();
    const percent = Math.max(0, Math.min(100, ((event.clientX - left) / width) * 100));
    range.current!.value = String(percent);
    show(percent);
  }

  /** The keys go on from where the line is now, also while it still moves by itself. */
  function catchUp() {
    if (box.current!.classList.contains(styles.yours)) return;
    range.current!.value = String(parseFloat(getComputedStyle(box.current!).getPropertyValue("--proof-cut")));
  }

  return (
    <div
      ref={box}
      className={styles.proof}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        drag(event);
      }}
      onPointerMove={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && drag(event)}
      onDragStart={(event) => event.preventDefault()}
    >
      <Picture name="before" alt="Before the fix: three guests, and the total says $NaN" />
      <Picture name="after" alt="After the fix: the total says $412" className={styles.after} />
      <span className={`${styles.tag} ${styles.tagBefore}`}>Before</span>
      <span className={`${styles.tag} ${styles.tagAfter}`}>After</span>
      <input
        ref={range}
        type="range"
        min="0"
        max="100"
        step="0.1"
        defaultValue="28"
        aria-label="Compare before and after"
        className={styles.range}
        onFocus={catchUp}
        onKeyDown={catchUp}
        onChange={(event) => show(Number(event.target.value))}
      />
      <span className={styles.cut} />
    </div>
  );
}

const Picture = ({ name, alt, className }: { name: string; alt: string; className?: string }) => (
  <picture className={className}>
    <source media="(max-width: 900px)" srcSet={`/landing/${name}-big.webp`} />
    <img src={`/landing/${name}-tall.webp`} alt={alt} />
  </picture>
);
