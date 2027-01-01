"use client";

import { useEffect, useRef } from "react";
import { formatTime } from "@/lib/steps";
import type { Segment } from "@/lib/sync";
import css from "./watch.module.css";

/** The steps with their times in the player. Press one to go there. */
export function StepRow({
  segments,
  index,
  disabled,
  onStep,
}: {
  segments: Segment[];
  /** Of the current segment. */
  index: number;
  disabled: boolean;
  onStep(index: number): void;
}) {
  const list = useRef<HTMLOListElement>(null);
  const steps = segments.flatMap((segment, i) => (segment.step === null ? [] : [{ ...segment, step: segment.step, i }]));

  // The row follows the video, but never moves the page.
  useEffect(() => {
    const row = list.current;
    const current = row?.querySelector<HTMLElement>("[aria-current]");
    if (!row || !current) return;
    row.scrollTo({ left: current.offsetLeft - (row.clientWidth - current.offsetWidth) / 2, behavior: "smooth" });
  }, [index]);

  if (steps.length === 0) return null;
  return (
    <ol ref={list} aria-label="Steps" className={css.steps} data-steps>
      {steps.map(({ i, step, label, start }) => (
        <li key={step}>
          <button
            type="button"
            title={label}
            disabled={disabled}
            aria-current={i === index ? "step" : undefined}
            onClick={() => onStep(i)}
          >
            <b>{step + 1}</b>
            <span>{label}</span>
            <time>{formatTime(start)}</time>
          </button>
        </li>
      ))}
    </ol>
  );
}
