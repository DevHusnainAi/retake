import type { View } from "@/lib/library-rules";
import type { Place } from "./space-menu";

type Shape = { counts: Record<View, number>; workspace: Place | null };

/** What the library looked like the last time, so that its loading page has the same shapes. Never set on the server. */
let last: Shape | undefined;
export const remember = (shape: Shape) => void (last = shape);

/** Before there was a last time: some videos, and one more tab. */
export const lastShape = (): Shape =>
  last ?? { counts: { all: 6, retaken: 1, "needs-you": 0, drafts: 0 }, workspace: null };

/** One or two videos are shown larger. */
export const fewOf = (videos: number) => (videos === 1 || videos === 2 ? videos : undefined);
