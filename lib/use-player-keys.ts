"use client";

import { useEffect, useEffectEvent } from "react";

/** Space plays and pauses, left and right jump between steps. */
export function usePlayerKeys(toggle: () => void, jump: (by: -1 | 1) => void, on = true) {
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (!on || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = event.target as HTMLElement;
    if (target.closest("input, textarea, select, [contenteditable], dialog, [popover]")) return;
    if (event.key === " ") {
      // A focused button or link keeps its own space key.
      if (target.closest("button, a") || event.repeat) return;
      toggle();
    } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      jump(event.key === "ArrowLeft" ? -1 : 1);
    } else return;
    event.preventDefault();
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
}
