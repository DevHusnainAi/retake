"use client";

import { useEffect, useState, useSyncExternalStore, type RefObject } from "react";

/** Whether this is in the window. With `once` it stays true from then on. */
export function useSeen(ref: RefObject<Element | null>, { threshold, once = false }: { threshold: number; once?: boolean }) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setSeen(entry.isIntersecting);
        if (once && entry.isIntersecting) observer.disconnect();
      },
      { threshold },
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, [ref, threshold, once]);
  return seen;
}

const LESS = "(prefers-reduced-motion: reduce)";
function onLess(changed: () => void) {
  const query = matchMedia(LESS);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
}
/** Someone asked for less motion, so nothing starts by itself. */
export const useStill = () => useSyncExternalStore(onLess, () => matchMedia(LESS).matches, () => false);

/**
 * The clouds drift with the mouse. An element with data-drift moves by that share of the window's width, against
 * the mouse, or with it when it is negative. Only what is on the screen is moved, and nothing while the mouse rests.
 */
export function Drift() {
  const still = useStill();
  useEffect(() => {
    if (still) return;
    const all = [...document.querySelectorAll<HTMLElement>("[data-drift]")];
    const goal = { x: 0, y: 0 };
    const now = { x: 0, y: 0 };
    /** What is on the screen. Null after scrolling, when that may have changed. */
    let shown: HTMLElement[] | null = null;
    let frame = 0;
    const onScreen = (element: HTMLElement) => {
      const { top, bottom } = element.getBoundingClientRect();
      return bottom > 0 && top < innerHeight && element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    };
    const step = () => {
      now.x += (goal.x - now.x) * 0.07;
      now.y += (goal.y - now.y) * 0.07;
      shown ??= all.filter(onScreen);
      for (const element of shown) {
        const by = Number(element.dataset.drift) * -innerWidth;
        element.style.translate = `${(now.x * by).toFixed(1)}px ${(now.y * by * 0.35).toFixed(1)}px`;
      }
      frame = Math.hypot(goal.x - now.x, goal.y - now.y) > 0.002 ? requestAnimationFrame(step) : 0;
    };
    const follow = ({ pointerType, clientX, clientY }: PointerEvent) => {
      if (pointerType !== "mouse") return; // a finger scrolls
      goal.x = (clientX / innerWidth) * 2 - 1;
      goal.y = (clientY / innerHeight) * 2 - 1;
      frame ||= requestAnimationFrame(step);
    };
    const scrolled = () => {
      shown = null;
      frame ||= requestAnimationFrame(step);
    };
    addEventListener("pointermove", follow, { passive: true });
    addEventListener("scroll", scrolled, { passive: true });
    return () => {
      removeEventListener("pointermove", follow);
      removeEventListener("scroll", scrolled);
      cancelAnimationFrame(frame);
      for (const element of all) element.style.translate = "";
    };
  }, [still]);
  return null;
}
