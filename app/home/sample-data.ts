import type { Said } from "@/app/r/[token]/watch";
import type { Playable, Sender } from "@/lib/types";

// The sample on the home page. Made up, and the page says that it is a sample.

/** Husnain made this. The others are free photos from Unsplash with made up names. */
export const portrait = (name: string) => `/landing/people/${name.toLowerCase()}.webp`;

export const SAMPLE_TITLE = "Posters, round 2";
export const SAMPLE_SENDER: Sender = { name: "Husnain", photo: portrait("Husnain") };

export const SAMPLE_VIDEO: Playable = {
  video: "/landing/show.mp4",
  still: "/landing/show.webp",
  duration: 22,
  steps: [
    { id: "1", label: "All three", t: 2.6 },
    { id: "2", label: "The date", t: 10.8 },
    { id: "3", label: "The pick", t: 18.8 },
  ],
};


const say = (name: string, text: string, step: number | null, seconds: number, order: number): Said => ({
  name,
  photo: portrait(name),
  text,
  retake: null,
  fromLink: true,
  createdAt: order,
  step,
  seconds,
} as Said);

export const SAMPLE_COMMENTS: Said[] = [
  say("Omar", "The pink one. No contest.", 0, 4.9, 1),
  say("Priya", "Yes, much easier to read the date now.", 1, 1.7, 2),
  say("Jonas", "Can we use the green one online?", 1, 6, 3),
  say("Maya", "👏", 2, 0.8, 4),
  say("Maya", "Sending it to print today.", 2, 1.7, 5),
  say("Omar", "❤️", 2, 2.5, 6),
];

type Spot = [left: number, top: number, width: number];
/** What people could send instead of meeting: the picture, its title, who sends it and how long it is. Then how near
 * it flies, where it is on a wide window, and where on a phone if it fits there. Left and width in vw, top in vh. */
export const WALL: [string, string, string, string, number, Spot, Spot?][] = [
  ["plan", "Flat 2B, bigger", "Priya", "2:05", 0.8, [27, 10, 16]],
  ["pack", "Pick one can", "Omar", "0:48", 0.75, [67, 11, 15], [52, 14, 45]],
  ["logo", "Six logo ideas", "Maya", "1:20", 0.85, [6, 72, 17], [52, 60, 45]],
  ["maths", "Homework help", "Jonas", "3:10", 0.8, [48, 73, 16]],
  ["book", "Which cover?", "Priya", "0:52", 0.9, [83, 42, 19], [-5, 82, 50]],
  ["cabin", "The total says NaN", "Jonas", "0:26", 1, [87, 74, 18]],
  ["chart", "December numbers", "Omar", "1:00", 1.05, [46, 12, 17], [46, 82, 46]],
  ["code", "Why the test fails", "Maya", "1:34", 1.1, [-5, 41, 20]],
  ["slide", "Spring plan, page by page", "Husnain", "4:15", 1.2, [66, 70, 19]],
  ["app", "First three screens", "Husnain", "0:58", 1.3, [2, 13, 21], [-5, 12, 53]],
  ["map", "The way to the lake", "Maya", "1:12", 1.35, [84, 15, 20]],
  ["train", "New ticket page", "Husnain", "1:47", 1.4, [25, 71, 20], [-5, 58, 53]],
];
