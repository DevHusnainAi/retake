import type { Bug } from "./library-rules";

// The card that was just pressed. Until the report comes, its page already has the title and pictures.

const KEEP_MS = 10_000;
let opened: Bug | null = null;

export function setOpened(bug: Bug) {
  opened = bug;
  // Later it may have changed.
  setTimeout(() => opened === bug && (opened = null), KEEP_MS);
}

export const openedAt = (path: string) => (opened && path === `/report/${opened.id}` ? opened : null);
