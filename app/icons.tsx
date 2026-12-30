// Every icon of the app, drawn as lines on a grid of 24. "solid" ones are filled instead.

const LINES = {
  link: "M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1",
  check: "m5 12.5 4.5 4.5L19 7.5",
  again: "M5 12a7 7 0 1 0 2.2-5.1M7 3v4.2h4.2",
  sound: "M4 9.5v5h3.5l4.5 4v-13l-4.5 4zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11",
  soundOff: "M4 9.5v5h3.5l4.5 4v-13l-4.5 4zM16 9.5l5 5m0-5-5 5",
  fullScreen: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  leaveFullScreen: "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5",
  large: "M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7",
  small: "M20 10h-6V4M14 10l7-7M4 14h6v6M10 14l-7 7",
};
const SOLID = {
  play: "M8 5v14l11-7z",
  pause: "M6.5 5h4v14h-4zM13.5 5h4v14h-4z",
  more: "M3.25 12a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 1 0-3.5 0M10.25 12a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 1 0-3.5 0M17.25 12a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 1 0-3.5 0",
};

export type IconName = keyof typeof LINES | keyof typeof SOLID;

/** Only a picture: the button around it has the name. */
export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  const solid = name in SOLID;
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`shrink-0 ${solid ? "fill-current" : "fill-none stroke-current stroke-[1.75]"} ${className}`}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={{ ...LINES, ...SOLID }[name]} />
    </svg>
  );
}
