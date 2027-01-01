"use client";

import { useRef } from "react";
import { useSeen } from "./motion";
import styles from "./home.module.css";

type Props = {
  as?: "div" | "article" | "dl" | "h2" | "p";
  className?: string;
  children: React.ReactNode;
  onPointerMove?: React.PointerEventHandler<HTMLElement>;
};

/** Comes in softly the first time it is in the window. */
export function Reveal({ as, className = "", ...props }: Props) {
  // One of the names is enough for the types: all of them take these props.
  const Tag = (as ?? "div") as "div";
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeen(ref, { rootMargin: "0px 0px -8%", once: true });
  return <Tag ref={ref} className={`${styles.reveal} ${seen ? styles.in : ""} ${className}`} {...props} />;
}

/** A panel with a light on its edge that follows the mouse. */
export const Card = ({ className = "", ...props }: Omit<Props, "onPointerMove">) => (
  <Reveal
    className={`${styles.card} ${className}`}
    onPointerMove={({ currentTarget: card, clientX, clientY }) => {
      const { left, top } = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${clientX - left}px`);
      card.style.setProperty("--my", `${clientY - top}px`);
    }}
    {...props}
  />
);
