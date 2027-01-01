import { useSyncExternalStore } from "react";

const KEY = "retake-name";
const read = () => {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return ""; // storage is blocked, so the name is asked for every time
  }
};
const keep = (name: string) => {
  try {
    localStorage.setItem(KEY, name);
  } catch {}
};

/** The name someone gave in this browser, under a comment or beside a video. */
export const useMyName = () => [useSyncExternalStore(() => () => {}, read, () => ""), keep] as const;
