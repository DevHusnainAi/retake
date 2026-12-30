import type { Side } from "@/lib/sync";
import { SoundButton, VideoFailed } from "./controls";
import type { Player } from "./side-by-side";
import { NAME, StageSide } from "./stage";

/** One video of the player, with what can be done to it. */
export function Panel({
  side,
  player,
  still,
  large,
  onLarge,
}: {
  side: Side;
  player: Player;
  still?: string;
  large: boolean;
  onLarge(): void;
}) {
  const { waiting, failed } = player[side];
  return (
    <StageSide
      side={side}
      aria-label={NAME[side]}
      data-waiting={waiting}
      data-large={large || undefined}
      tools={
        <>
          {/* The delay keeps very short waits from flashing. */}
          <p
            aria-hidden={!waiting}
            className={`truncate rounded-md bg-raised px-2 text-sm leading-6 transition-opacity duration-200 ${
              waiting ? "opacity-100 delay-150" : "opacity-0"
            }`}
          >
            Waiting for {NAME[side === "before" ? "after" : "before"]}
          </p>
          <div className="relative z-10 -mr-2.5 ml-auto flex">
            <LargeButton on={large} label={`${NAME[side]} large`} onClick={onLarge} />
            <SoundButton
              on={player.sound === side}
              label={`Sound from ${NAME[side]}`}
              onClick={() => player.toggleSound(side)}
            />
          </div>
        </>
      }
    >
      <video
        {...player.videoProps[side]}
        // The button above does the same for keyboards and screen readers.
        onClick={onLarge}
      />
      {/* Not a poster: that disappears at the first seek, before there is a frame. */}
      {still && !player.started && (
        // eslint-disable-next-line @next/next/no-img-element -- its address only works for a few hours
        <img src={still} alt="" className="still" />
      )}
      {failed && <VideoFailed onRetry={() => player.retry(side)} />}
    </StageSide>
  );
}

function LargeButton({ on, label, onClick }: { on: boolean; label: string; onClick(): void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={onClick}
      className="tap flex size-11 items-center justify-center rounded-xl"
    >
      <svg
        viewBox="0 0 24 24"
        className="size-5.5 fill-none stroke-current stroke-2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={on ? "M20 10h-6V4M14 10l7-7M4 14h6v6M10 14l-7 7" : "M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"} />
      </svg>
    </button>
  );
}
