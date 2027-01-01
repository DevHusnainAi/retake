"use client";

import { useRef } from "react";
import type { Side } from "@/lib/sync";
import css from "./compare.module.css";

/** A press that moves less than this, in pixels, is a tap. */
const SLOP = 4;

/** Two pictures or videos on top of each other, with a line to drag across them: before on its left, after on its right. */
export function Compare({
  before,
  after,
  tags = { before: "Before", after: "After" },
  step,
  onTap,
  apart,
  children,
  ...box
}: {
  before: React.ReactNode;
  after: React.ReactNode;
  tags?: Record<Side, React.ReactNode>;
  /** How far an arrow key moves the line, in percent. */
  step: number;
  /** A press that is not a drag. Without it, the line goes to where the press is. */
  onTap?(): void;
  /** Shows them beside each other, without the line, and on a phone below each other. The shape of each: its width by its height. */
  apart?: Record<Side, number> | false;
  /** On top of both. */
  children?: React.ReactNode;
} & Omit<React.ComponentProps<"div">, "ref" | "style">) {
  const root = useRef<HTMLDivElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const start = useRef({ x: 0, y: 0 });
  const dragging = useRef(false);

  function say(percent: number) {
    const left = Math.round(percent);
    range.current!.setAttribute("aria-valuetext", `${left}% before, ${100 - left}% after`);
  }

  function show(percent: number) {
    const { style, dataset } = root.current!;
    dataset.moved = "";
    style.setProperty("--proof-cut", `${percent}%`);
    dataset.near = percent < 14 ? "before" : percent > 86 ? "after" : "";
    say(percent);
  }

  function drag(event: React.PointerEvent) {
    const { left, width } = root.current!.getBoundingClientRect();
    const percent = Math.max(0, Math.min(100, ((event.clientX - left) / width) * 100));
    range.current!.value = String(percent);
    show(percent);
  }

  /** The keys go on from where the line is now, also while it still moves by itself. */
  function catchUp() {
    if (root.current!.dataset.moved !== undefined) return;
    const percent = parseFloat(getComputedStyle(root.current!).getPropertyValue("--proof-cut"));
    range.current!.value = String(percent);
    say(percent);
  }

  const onButton = (event: React.SyntheticEvent) => (event.target as Element).closest("button") !== null;

  return (
    <div
      {...box}
      ref={root}
      className={`${css.compare} ${box.className ?? ""}`}
      data-apart={apart ? "" : undefined}
      style={
        apart
          ? ({
              "--before-shape": apart.before,
              "--after-shape": apart.after,
              "--columns": `minmax(0, ${apart.before}fr) minmax(0, ${apart.after}fr)`,
            } as React.CSSProperties)
          : undefined
      }
      onPointerDown={(event) => {
        dragging.current = false;
        if (apart || event.button !== 0 || (event.target as Element).closest("button:not([data-through])")) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        start.current = { x: event.clientX, y: event.clientY };
        if (onTap) return;
        dragging.current = true;
        drag(event);
      }}
      onPointerMove={(event) => {
        if (apart || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const x = Math.abs(event.clientX - start.current.x);
        // A finger that goes up or down scrolls the page, and the line stays.
        if (!dragging.current && (x <= SLOP || x <= Math.abs(event.clientY - start.current.y))) return;
        dragging.current = true;
        drag(event);
      }}
      onClick={(event) => {
        if (!dragging.current && !onButton(event)) onTap?.();
      }}
      onDragStart={(event) => event.preventDefault()}
    >
      <div className={css.before}>{before}</div>
      <div className={css.after}>{after}</div>
      <span className={css.tag} data-tag="before">
        {tags.before}
      </span>
      <span className={css.tag} data-tag="after">
        {tags.after}
      </span>
      {!apart && (
        <>
          <input
            ref={range}
            type="range"
            min="0"
            max="100"
            step={step}
            defaultValue="50"
            aria-label="Compare before and after"
            className={css.range}
            onFocus={catchUp}
            onKeyDown={(event) => {
              catchUp();
              if (event.key !== " " || !onTap) return;
              event.preventDefault();
              if (!event.repeat) onTap();
            }}
            onChange={(event) => show(Number(event.target.value))}
          />
          <span className={css.cut} />
        </>
      )}
      {children}
    </div>
  );
}
