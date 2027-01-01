"use client";

import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/app/icons";
import { LightPage } from "@/app/light/frame";
import light from "@/app/light/light.module.css";
import { StepRow } from "@/app/r/[token]/step-row";
import { formatTime, LIMIT } from "@/lib/steps";
import { pairSteps } from "@/lib/sync";
import { FinalLook } from "./final-look";
import { FirstVideo } from "./first-video";
import { canFloat } from "./floating";
import css from "./record.module.css";
import { canRecord } from "./screen";
import { Setup } from "./setup";
import { MarkButton, StepLine } from "./steps";
import { StreamVideo } from "./stream-video";
import { useRecorder, type Original } from "./use-recorder";
import { Waiting } from "./waiting";
import { Wave } from "./wave";
import { YourVideos } from "./your-videos";

const WARN_AT = 30;

/** Records a video: the screen, and the person beside it when they want. With an original it is a retake of that one. */
export function Studio({
  workspaceId,
  original,
  videos = original !== undefined,
}: {
  workspaceId?: string;
  original?: Original;
  /** They have some, to go back to. */
  videos?: boolean;
}) {
  const supported = useSyncExternalStore(() => () => {}, canRecord, () => true);
  const { phase, busy, notice, mic, cam, blocked, taken, session, preview, floating, float, start, openEditor, cancel, stop } =
    useRecorder(original, workspaceId);
  const first = useRef<HTMLVideoElement>(null);
  const [firstTime, setFirstTime] = useState(0);

  if (!supported) {
    return (
      <LightPage>
        <main className={light.message}>
          <h1>Recording needs a computer</h1>
          <p>This browser cannot record a screen. Open Retake in Chrome or Edge on a computer.</p>
          <Link href="/" className={light.solid}>
            Back to the home page
          </Link>
        </main>
      </LightPage>
    );
  }

  if (phase.name === "offline") {
    return (
      <LightPage>
        <main className={light.message} role="alert">
          <h1>{phase.again ? "Still offline" : "You are offline"}</h1>
          <p>Your recording is safe in this browser. Connect to the internet, and it opens by itself.</p>
          <button type="button" className={light.solid} onClick={() => openEditor(phase.editor, true)}>
            Open my recording
          </button>
        </main>
      </LightPage>
    );
  }

  const live = phase.name === "recording" ? phase : null;
  const ready = phase.name === "setup" || phase.name === "picking";
  const left = live ? Math.ceil(LIMIT - live.elapsed) : LIMIT;

  const segments = original ? pairSteps(original.video, original.video) : [];
  // Only a retake of a video with steps has any.
  const steps = live?.draft.steps ?? [];
  const mark = <MarkButton steps={steps} onMark={() => session.current?.mark()} />;

  const buttons = live && (
    <>
      <button type="button" className={css.stop} onClick={stop} aria-label="Stop recording">
        <span />
      </button>
      <p className={css.time}>
        <b role="timer">{formatTime(live.elapsed)}</b>
        <span role="status">
          {left <= WARN_AT ? `${left} seconds left` : live.paused ? "Paused" : "Recording"}
        </span>
      </p>
    </>
  );
  // Unplugged, or taken away by the browser. The rest goes on.
  const sound = taken.mic && mic.stream === taken.mic ? taken.mic : null;
  const face = ready || phase.name === "countdown" || phase.name === "starting" || cam.stream === taken.cam ? cam.stream : null;
  const lost = [taken.mic && !sound && "microphone", taken.cam && !face && "camera"].filter(Boolean).join(" and the ");
  const warning = live && lost && (
    <p role="alert" className={css.lost}>
      The {lost} stopped. Your recording goes on without it.
    </p>
  );
  const pause = live && (
    <button type="button" className={light.quiet} onClick={() => session.current?.togglePause()}>
      <Icon name={live.paused ? "recorded" : "pause"} className="size-4" />
      {live.paused ? "Resume" : "Pause"}
    </button>
  );

  return (
    <LightPage locked={busy || !ready} actions={videos && phase.name === "setup" && <YourVideos />}>
      {floating &&
        createPortal(
          <div className={`${light.page} ${css.floating}`}>
            {live ? (
              <>
                {buttons}
                {pause}
                {mark}
                {warning}
              </>
            ) : (
              <p>{phase.name === "countdown" ? `Starting in ${phase.left}` : "Your controls stay here while you record."}</p>
            )}
          </div>,
          floating.document.body,
        )}

      <main className={css.main} data-phase={ready ? "setup" : phase.name}>
        {ready && (
          <div className={css.title}>
            <h1>{original ? "Record again" : "Record a video"}</h1>
            {original && <p>Show “{original.title}” the same way as in the first video.</p>}
            <Waiting reportId={original?.reportId} />
          </div>
        )}

        <section aria-label="Recorder" className={css.player}>
          <div className={css.stage} data-calm={(!preview && !ready) || undefined}>
            {preview && !ready && <StreamVideo stream={preview} aria-label="The screen you are recording" className={css.screen} />}
            {face && (
              <StreamVideo
                stream={face}
                aria-label="Your camera"
                className={css.cam}
                data-small={!ready || undefined}
              />
            )}
            {ready && !cam.stream && (
              <div className={css.blank}>
                <p>
                  <b>{cam.on ? "Allow your camera" : "Just your screen"}</b>
                  {cam.on ? "Your browser is asking. You can also record without it." : "Turn the camera on to be in the corner of your video."}
                </p>
              </div>
            )}
            {phase.name === "countdown" && (
              <div className={css.count}>
                <p role="timer" aria-live="assertive" key={phase.left}>
                  {phase.left}
                </p>
                <button type="button" className={light.quiet} onClick={cancel}>
                  Cancel
                </button>
              </div>
            )}
            {phase.name === "finishing" && (
              <div className={css.count}>
                <span role="status">Finishing your recording…</span>
              </div>
            )}
            {!preview && live && (
              <div className={css.away} aria-hidden="true">
                <p>{formatTime(live.elapsed)}</p>
                <span>Go to what you want to show. This page keeps recording.</span>
              </div>
            )}
          </div>

          {live && (
            <div className={css.controls}>
              {buttons}
              {sound ? (
                <Wave stream={sound} still={live.paused} />
              ) : (
                <p className={css.silent}>Microphone off</p>
              )}
              {!floating && canFloat() && (
                <button type="button" className={light.quiet} onClick={float}>
                  Float controls
                </button>
              )}
              {pause}
              {mark}
              {warning}
              {steps.length > 0 && <StepLine steps={steps} />}
            </div>
          )}
          {ready && (
            <StepRow
              segments={segments}
              index={segments.findLastIndex(({ start }) => start <= firstTime)}
              disabled={false}
              // A hair later, or rounding shows the end of the step before it.
              onStep={(i) => (first.current!.currentTime = segments[i].start + 0.001)}
            />
          )}
        </section>

        {ready && (
          <Setup
            picking={phase.name === "picking"}
            notice={notice}
            mic={mic}
            cam={cam}
            blocked={blocked}
            onStart={start}
          >
            {original ? (
              <FirstVideo ref={first} video={original.video} onTime={setFirstTime} />
            ) : (
              <FinalLook cam={cam.stream} />
            )}
          </Setup>
        )}
      </main>
    </LightPage>
  );
}
