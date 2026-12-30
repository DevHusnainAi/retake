export function PlayButton({
  playing,
  ended = false,
  className = "",
  ...button
}: { playing: boolean; ended?: boolean; } & React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={`btn btn-secondary size-11 shrink-0 p-0 ${className}`}
      {...button}
    >
      <svg viewBox="0 0 24 24" className="size-1/2 fill-current" aria-hidden="true">
        {playing ? (
          <path d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z" />
        ) : ended ? (
          <path
            d="M5 12a7 7 0 1 0 2.2-5.1M7 3v4.2h4.2"
            className="fill-none stroke-current stroke-2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <path d="M8 5v14l11-7z" />
        )}
      </svg>
      <span className="sr-only">{playing ? "Pause" : ended ? "Play again" : "Play"}</span>
    </button>
  );
}
