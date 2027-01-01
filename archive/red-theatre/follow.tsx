"use client";

import { useEffect, useRef } from "react";

/** Tells the opening where the mouse is, from -1 to 1, so that its layers can lean and its light can follow. */
export function Follow() {
  const mark = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    const scene = mark.current!.parentElement!;
    const move = (event: PointerEvent) => {
      if (scrollY > innerHeight) return;
      scene.style.setProperty("--x", ((event.clientX / innerWidth) * 2 - 1).toFixed(3));
      scene.style.setProperty("--y", ((event.clientY / innerHeight) * 2 - 1).toFixed(3));
    };
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, []);
  return <span ref={mark} hidden />;
}
