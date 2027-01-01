import { useRef } from "react";
import { countWatch } from "@/app/actions";

/** Counts this browser once for this video. Its number is made for this video only and says nothing about it. */
export function useWatched(token: string) {
  const sent = useRef(false);
  return () => {
    if (sent.current) return;
    sent.current = true;
    try {
      const key = `retake:watched:${token}`;
      const watcher = localStorage.getItem(key) ?? crypto.randomUUID();
      localStorage.setItem(key, watcher);
      countWatch(token, watcher).catch(console.error);
    } catch {
      // Nothing can be kept in this browser, so it would count again every time.
    }
  };
}
