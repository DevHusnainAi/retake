import { Icon } from "./icons";

export function PlayButton({
  playing,
  ended = false,
  className = "",
  ...button
}: { playing: boolean; ended?: boolean } & React.ComponentProps<"button">) {
  return (
    <button type="button" className={`btn btn-secondary size-tap shrink-0 p-0 ${className}`} {...button}>
      <Icon name={playing ? "pause" : ended ? "again" : "play"} />
      <span className="sr-only">{playing ? "Pause" : ended ? "Play again" : "Play"}</span>
    </button>
  );
}
