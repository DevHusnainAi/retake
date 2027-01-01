import { LightPage } from "@/app/light/frame";
import { Player, type PlayerRef } from "@/app/r/[token]/player";
import css from "@/app/record/record.module.css";
import { useLeaveWarning } from "@/app/record/use-leave-warning";
import { pairSteps } from "@/lib/sync";
import type { Draft } from "@/lib/types";
import type { Clip } from "./clip";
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
  ended,
  busy,
  problem,
  onSave,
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
  /** Why the recording stopped by itself. */
  ended?: string;
  busy: Busy | null;
  problem: string | null;
  onSave(): void;
  children: React.ReactNode;
}) {
  useLeaveWarning(busy !== null);
  const take = { steps: draft.steps.flatMap((s) => (s.t === null ? [] : [{ ...s, t: s.t }])), duration: clip.duration };

  return (
    <LightPage time="noon" locked={busy !== null}>
      <main className={css.main} data-phase="review">
        <div className={css.title}>
          <h1>{title}</h1>
          {about && <p>{about}</p>}
        </div>
        <Player ref={ref} video={{ ...take, video: clip.screen }} segments={pairSteps(take, take)} cam={clip.cam} />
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
            {problem && (
              <a href={clip.screenUrl} download={`recording.${clip.screen.type.includes("mp4") ? "mp4" : "webm"}`} className={css.discard}>
                Or keep a copy on this computer{clip.cam && ", without the camera"}
              </a>
            )}
            <Discard draft={draft} disabled={busy !== null} />
          </div>
        </form>
      </main>
    </LightPage>
  );
}
