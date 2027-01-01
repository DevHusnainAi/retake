import { useRouter } from "next/navigation";
import { useState } from "react";
import { LightPage } from "@/app/light/frame";
import { Player, type PlayerRef } from "@/app/r/[token]/player";
import css from "@/app/record/record.module.css";
import { deleteDraft } from "@/lib/local";
import { pairSteps } from "@/lib/sync";
import type { Draft } from "@/lib/types";
import type { Clip } from "./clip";
import { ENDED } from "./ended";
import type { Busy } from "./use-share";

/** What was just recorded: watch it beside what it still needs, then save it or start again. */
export function Finish({
  ref,
  draft,
  clip,
  title,
  about,
  name,
  action,
  ended,
  busy,
  problem,
  onSave,
  children,
}: {
  ref?: React.Ref<PlayerRef>;
  draft: Draft;
  clip: Clip;
  title: string;
  /** Below the title. */
  about?: string;
  /** Of the card. */
  name: string;
  /** On the button that saves it. */
  action: string;
  /** Why the recording stopped by itself. */
  ended?: string;
  busy: Busy | null;
  problem: string | null;
  onSave(): void;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [asks, setAsks] = useState(false);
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
              <b aria-live="polite">{busy ? busy.doing : action}</b>
            </button>
            {asks ? (
              <button
                type="button"
                className={css.discard}
                disabled={busy !== null}
                onBlur={() => setAsks(false)}
                onClick={async () => {
                  await deleteDraft(draft.id);
                  router.replace(draft.reportId ? `/report/${draft.reportId}/retake` : "/record");
                }}
              >
                Press again to delete it
              </button>
            ) : (
              <button type="button" className={css.discard} disabled={busy !== null} onClick={() => setAsks(true)}>
                Delete and record again
              </button>
            )}
          </div>
        </form>
      </main>
    </LightPage>
  );
}
