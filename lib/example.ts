/** The share link of the report that the home page plays. To show another one, change this and run
 * e2e/example-pictures.mjs. Its owner is a user of its own, never deleted in clean-ups. */
export const EXAMPLE = "qaQ6zLudxGoszi0aWfqHA3TTyLyKPhml";

/** Seconds on the last frame before the example starts again. */
export const REST = 2.5;

/** The first pictures, shown until the videos load. The name changes with the report, so they never
 * show another one's. */
export const picture = (side: "before" | "after") => `/example/${EXAMPLE.slice(0, 8)}-${side}.webp`;

/** Next to it on the home page. */
export const CAPTION = "A demo shop with a real bug.";
