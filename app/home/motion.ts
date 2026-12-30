"use client";

import { useEffect, useEffectEvent, useState, useSyncExternalStore, type RefObject } from "react";

// What the moving parts of the home page share. All of it stops when the page is left.

/** Whether this is in the window. With `once` it stays true from then on. */
export function useSeen(
  ref: RefObject<Element | null>,
  { threshold, rootMargin, once = false }: { threshold?: number; rootMargin?: string; once?: boolean },
) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setSeen(entry.isIntersecting);
        if (once && entry.isIntersecting) observer.disconnect();
      },
      { threshold, rootMargin },
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, [ref, threshold, rootMargin, once]);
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

/** Runs before every frame while `on`. */
export function useFrames(on: boolean, each: (now: number) => void) {
  const frame = useEffectEvent(each);
  useEffect(() => {
    if (!on) return;
    let id = requestAnimationFrame(function tick(now) {
      frame(now);
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [on]);
}

/** A browser may refuse to play. Then the picture stays. */
export const play = (video: HTMLVideoElement) => void video.play().catch(() => {});
