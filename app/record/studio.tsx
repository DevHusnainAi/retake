"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/app/icons";
import { LightPage } from "@/app/light/frame";
import light from "@/app/light/light.module.css";
import { formatTime, LIMIT } from "@/lib/steps";
import { canFloat } from "./floating";
import type { MediaInput } from "./inputs";
import css from "./record.module.css";
import { canRecord } from "./screen";
import { useRecorder } from "./use-recorder";
import { Wave } from "./wave";

const WARN_AT = 30;

/** Shows a stream. The person sees themselves as in a mirror. The video that is made is not turned around. */
function Live({ stream, ...props }: { stream: MediaStream } & React.ComponentProps<"video">) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
  }, [stream]);
  return <video ref={video} autoPlay muted playsInline {...props} />;
}

/** Records a video: the screen, and the person beside it when they want. */
export function Studio({ workspaceId }: { workspaceId?: string }) {
  const supported = useSyncExternalStore(() => () => {}, canRecord, () => true);
  const { phase, busy, notice, mic, cam, session, preview, floating, float, start, cancel, stop } =
    useRecorder(undefined, workspaceId);
  const [quiet, setQuiet] = useState(false);

  if (!supported) {
    return (
      <LightPage time="dawn">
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

  const live = phase.name === "recording" ? phase : null;
  const ready = phase.name === "setup" || phase.name === "picking";
  const left = live ? Math.ceil(LIMIT - live.elapsed) : LIMIT;

  // The sun waits at the start of the sky, and has set once it is over.
  const gone = ready ? undefined : live ? Math.floor(live.elapsed) / LIMIT : phase.name === "countdown" ? 0 : 1;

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
  const pause = live && (
    <button type="button" className={light.quiet} onClick={() => session.current?.togglePause()}>
      <Icon name={live.paused ? "recorded" : "pause"} className="size-4" />
      {live.paused ? "Resume" : "Pause"}
    </button>
  );

  return (
    <LightPage time="dawn" locked={busy} gone={gone}>
      {floating &&
        createPortal(
          <div className={`${light.page} ${css.floating}`}>
            {live ? (
              <>
                {buttons}
                {pause}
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
            <h1>Record a video</h1>
          </div>
        )}

        <section aria-label="Recorder" className={css.player}>
          <div className={css.stage} data-calm={(!preview && !ready) || undefined}>
            {preview && !ready && <Live stream={preview} aria-label="The screen you are recording" className={css.screen} />}
            {cam.stream && (
              <Live
                stream={cam.stream}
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
              {mic.stream ? (
                <Wave stream={mic.stream} still={live.paused} />
              ) : (
                <p className={css.silent}>Microphone off</p>
              )}
              {!floating && canFloat() && (
                <button type="button" className={light.quiet} onClick={float}>
                  Float controls
                </button>
              )}
              {pause}
            </div>
          )}
        </section>

        {ready && (
          <section aria-label="Before you record" className={css.panel}>
            <h2>Before you start</h2>
            <Row label="Camera" input={cam} hint="You, in the corner" />
            <Row
              label="Microphone"
              input={mic}
              hint={mic.stream && quiet ? "No sound yet. Say something." : mic.stream ? "Say something to test it" : "Your voice"}
            />
            {mic.stream && (
              <div className={css.level}>
                <Wave stream={mic.stream} onQuiet={setQuiet} />
              </div>
            )}
            <div className={css.go}>
              {notice && <p role="alert">{notice}</p>}
              <button type="button" className={css.record} disabled={phase.name === "picking"} onClick={start}>
                <span />
                {phase.name === "picking" ? "Waiting for your screen…" : "Choose a screen"}
              </button>
              <small>Up to {LIMIT / 60} minutes. Nobody sees it until you share it.</small>
            </div>
          </section>
        )}
      </main>
    </LightPage>
  );
}

function Row({ label, input, hint }: { label: string; input: MediaInput; hint: string }) {
  return (
    <button type="button" role="switch" aria-label={label} aria-checked={input.on} onClick={input.toggle} className={css.row}>
      <span>
        <b>{label}</b>
        <span role={input.problem ? "alert" : undefined}>
          {input.problem ?? (input.on && !input.stream ? "Allow it in your browser" : hint)}
        </span>
      </span>
      <i aria-hidden="true" />
    </button>
  );
}
