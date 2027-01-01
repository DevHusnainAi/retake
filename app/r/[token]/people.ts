/** One press on the watch page. Each is saved as a comment of only this. */
export const REACTIONS = ["👍", "❤️", "😂", "👏", "👀"];

const HUES = [262, 24, 168, 330, 212, 95];

/** The color of a name: the same for the same person everywhere. Two names can have one. */
const hueOf = (name: string) => HUES[[...name.trim()].reduce((sum, letter) => (sum * 31 + letter.codePointAt(0)!) % 9973, 0) % HUES.length];

/** The color of everyone who wrote these. */
export const colorsOf = (comments: { name: string }[]) => new Map(comments.map(({ name }) => [name, hueOf(name)]));

/** One for each comment or reaction, which stays the same when the server has saved it. So it slides in only once. */
export function keysOf(replies: { name: string; time: number | null; text: string }[]) {
  const seen = new Map<string, number>();
  return replies.map(({ name, time, text }) => {
    const key = JSON.stringify([name, time, text]);
    const nth = seen.get(key) ?? 0;
    seen.set(key, nth + 1);
    return key + nth;
  });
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
