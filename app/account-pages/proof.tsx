"use client";

import { useRef } from "react";
import { useSeen } from "@/app/home/motion";
import { Compare } from "@/app/light/compare";
import styles from "./proof.module.css";

/** The same page before and after a change, with a line to drag across it. When it is first seen, the line moves once by itself, in CSS. */
export function Proof() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeen(ref, { threshold: 0.5, once: true });
  // The home page moves the frame, so that the two movements are not on one element, where only one would play.
  return (
    <div ref={ref} className={styles.frame} data-seen={seen || undefined}>
      <Compare
        className={styles.proof}
        step={0.1}
        before={<Picture name="before" alt="Before: a small grey page for a train ticket" />}
        after={<Picture name="after" alt="After: the same page in green, with a big ticket" />}
      />
    </div>
  );
}

const Picture = ({ name, alt }: { name: string; alt: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- one fixed size, already small
  <img src={`/landing/train-${name}.webp`} alt={alt} width={1440} height={810} />
);
