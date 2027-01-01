// When this browser last had each video open, so that the library can say which ones have a new comment. Only here:
// another browser starts to count from its own first visit.

const KEY = "seen";

/** `since` is the first visit of the library: what was written before that is not new. */
type Seen = { since?: number; [reportId: string]: number | undefined };

export function readSeen(): string {
  try {
    return localStorage.getItem(KEY) ?? "{}";
  } catch {
    return "{}"; // blocked: then nothing is ever new
  }
}

/** Without an id it only starts to count. */
export function markSeen(reportId?: string) {
  try {
    const seen: Seen = JSON.parse(readSeen());
    seen.since ??= Date.now();
    if (reportId) seen[reportId] = Date.now();
    localStorage.setItem(KEY, JSON.stringify(seen));
  } catch (error) {
    console.error(error);
  }
}

/** Whether someone else wrote a comment after the last visit. */
export function isNew(
  { id, people }: { id: string; people: { name: string; last: number | null }[] },
  me: string | undefined,
  seen: string,
): boolean {
  const all: Seen = JSON.parse(seen);
  const visit = all[id] ?? all.since;
  return visit !== undefined && people.some(({ name, last }) => name !== me && last !== null && last > visit);
}
