// A comment that was typed before signing in, until the person is back on the same page.

const KEY = "retake-comment";
type Waiting = { path: string; text: string; /** Where the video was, in seconds. */ time: number };

export function keepComment(comment: Omit<Waiting, "path">) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...comment, path: location.pathname }));
  } catch {
    // Storage is blocked. They come back to the video and type it again.
  }
}

/** Gives it once. */
export function takeComment(): Waiting | null {
  try {
    const waiting = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Waiting | null;
    if (waiting?.path !== location.pathname) return null;
    sessionStorage.removeItem(KEY);
    return waiting;
  } catch {
    return null;
  }
}
