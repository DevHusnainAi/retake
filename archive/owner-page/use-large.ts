"use client";

import { useEffect, useRef, useState } from "react";
import type { Side } from "./sync";

/** Shows one video over the whole window. Only attributes change, so nothing loads again, and the
 * page behind keeps its height and does not move. */
export function useLarge() {
  const place = useRef<HTMLDivElement>(null);
  const [{ large, height }, setState] = useState<{ large: Side | null; height?: number }>({ large: null });

  function toggle(side: Side) {
    const height = place.current?.offsetHeight;
    setState((now) => (now.large === side ? { large: null } : { large: side, height: now.height ?? height }));
  }

  const open = large !== null;
  useEffect(() => {
    if (!open) return;
    // Nothing behind it can be reached or scrolled.
    const behind: HTMLElement[] = [];
    for (let node: HTMLElement = place.current!; node !== document.body; node = node.parentElement!) {
      for (const other of node.parentElement!.children) {
        if (other !== node && other instanceof HTMLElement && !other.inert) behind.push(other);
      }
    }
    behind.forEach((element) => (element.inert = true));
    document.documentElement.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setState({ large: null });
    };
    window.addEventListener("keydown", onKey);
    return () => {
      behind.forEach((element) => (element.inert = false));
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return { large, toggle, place: { ref: place, style: { height } } };
}
