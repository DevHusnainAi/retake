import { LightPage } from "@/app/light/frame";
import { Player, type PlayerRef } from "@/app/r/[token]/player";
import css from "@/app/record/record.module.css";
import { useLeaveWarning } from "@/app/record/use-leave-warning";
import { YourVideos } from "@/app/record/your-videos";
import { MIN_KEPT, realCut, type Cut } from "@/lib/cut";
import { pairSteps } from "@/lib/sync";
import type { Draft } from "@/lib/types";
import type { Clip } from "./clip";
import line from "./cut.module.css";
import { CutLine } from "./cut-line";
import { Discard } from "./discard";
import { ENDED } from "./ended";
import type { Busy } from "./use-share";

/** What was just recorded: watch it beside what it still needs, then save it or start again. */
export function Finish({
  ref,
  draft,
  clip,
  title = "Ready to share",
  about,
  name,
  videos,
  ended,
  busy,
  problem,
  onCut,
  onSave,
  onSaveFull,
  children,
}: {
  ref?: React.Ref<PlayerRef>;
  draft: Draft;
  clip: Clip;
  title?: string;
  /** Below the title. */
  about?: string;
  /** Of the card. */
  name: string;
  /** They have some, to go back to. */
  videos: boolean;
  /** Why the recording stopped by itself. */
  ended?: string;
  busy: Busy | null;
  problem: string | null;
  onCut(cut: Cut | undefined): void;
  onSave(): void;
  /** When cutting failed. */
  onSaveFull?: () => void;
  children: React.ReactNode;
}) {
  useLeaveWarning(busy !== null);
  const take = { steps: draft.steps.flatMap((s) => (s.t === null ? [] : [{ ...s, t: s.t }])), duration: clip.duration };

  const { duration } = clip;
  const cut = draft.cut ?? { from: 0, to: duration };

  return (
    <LightPage locked={busy !== null} actions={videos && busy === null && <YourVideos />}>
      <main className={css.main} data-phase="review">
        <div className={css.title}>
          <h1>{title}</h1>
          {about && <p>{about}</p>}
        </div>
        <Player
          ref={ref}
          video={{ ...take, video: clip.screen }}
          segments={pairSteps(take, take)}
          cam={clip.cam}
          cut={{
            ...cut,
            line: (time, seek) => (
              <CutLine
                cut={cut}
                steps={draft.steps}
                duration={duration}
                time={time}
                disabled={busy !== null || duration <= MIN_KEPT}
                onSeek={seek}
                onCut={(next) => onCut(realCut(next, duration))}
              />
            ),
          }}
          note={
            <div className={line.note}>
              <p role="status">
                {draft.cut
                  ? `${(duration - (cut.to - cut.from)).toFixed(1)} seconds are cut off.${onSaveFull ? "" : " The video is made again while you finish here."}`
                  : take.steps.length > 0 ? "Drag an end to cut it off. The steps always stay." : "Drag an end to cut it off."}
              </p>
              {draft.cut && (
                <button type="button" disabled={busy !== null} onClick={() => onCut(undefined)}>
                  Undo
                </button>
              )}
            </div>
          }
        />
        <form
          className={css.panel}
          aria-label={name}
          onSubmit={(event) => {
            event.preventDefault();
            onSave();
          }}
        >
          {children}
          <div className={css.go}>
            {ended && ENDED[ended] && <p role="status">{ENDED[ended]}</p>}
            {problem && <p role="alert">{problem}</p>}
            <button type="submit" className={css.record} disabled={busy !== null}>
              {busy && <span className={css.fill} style={{ transform: `scaleX(${busy.share})` }} />}
              <b aria-live="polite">{busy ? busy.doing : "Get the link"}</b>
            </button>
            {onSaveFull && !busy && (
              <button type="button" className={css.discard} onClick={onSaveFull}>
                Share the full video
              </button>
            )}
            {problem && (
              <a href={clip.screenUrl} download={`recording.${clip.screen.type.includes("mp4") ? "mp4" : "webm"}`} className={css.discard}>
                Or keep a copy{clip.cam && " without the camera"}
              </a>
            )}
            <Discard draft={draft} disabled={busy !== null} />
          </div>
        </form>
      </main>
    </LightPage>
  );
}
