import type { Pin } from "@/lib/reply-rules";

// A reply that was typed before signing in, until the person is back on the same page.

const KEY = "retake-reply";
type Waiting = Pin & { path: string; text: string };

export function keepReply(reply: Omit<Waiting, "path">) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...reply, path: location.pathname }));
  } catch {
    // Storage is blocked. They come back to the report and type it again.
  }
}

/** Gives it once. */
export function takeReply(): Waiting | null {
  try {
    const waiting = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Waiting | null;
    if (waiting?.path !== location.pathname) return null;
    sessionStorage.removeItem(KEY);
    return waiting;
  } catch {
    return null;
  }
}
