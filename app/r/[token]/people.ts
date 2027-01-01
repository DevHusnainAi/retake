/** One press on the watch page. Each is saved as a comment of only this. */
export const REACTIONS = ["👍", "❤️", "😂", "👏", "👀"];

const HUES = [262, 24, 168, 330, 212, 95];

/** A color for each name, in the order they first wrote, so that the first people never share one. */
export function colorsOf(comments: { name: string; createdAt: number }[]) {
  const names = new Set(comments.toSorted((a, b) => a.createdAt - b.createdAt).map(({ name }) => name));
  return new Map([...names].map((name, i) => [name, HUES[i % HUES.length]]));
}

export const colored = (hue: number) => ({ "--hue": hue }) as React.CSSProperties;

export const initial = (name: string) => [...name.trim()][0]?.toUpperCase() ?? "?";

/** Marks closer than `gap` seconds would cover each other, so they become one. In time order. */
export function groupMarks<T extends { time: number | null }>(marks: T[], gap: number) {
  const groups: (T & { time: number })[][] = [];
  for (const mark of marks) {
    if (mark.time === null) continue;
    const last = groups.at(-1);
    const placed = { ...mark, time: mark.time };
    if (last && mark.time - last[0].time < gap) last.push(placed);
    else groups.push([placed]);
  }
  return groups;
}
