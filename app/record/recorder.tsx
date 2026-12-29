"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Header, Message } from "@/app/header";
import { startRecording, type EndReason, type RecorderState, type Session } from "@/lib/recorder";
import { CAM, formatTime, LIMIT, stepName } from "@/lib/steps";
import type { Draft, Step } from "@/lib/types";
import { closeFloating, openFloating } from "./floating";
import { CamPreview, MicLevel, Toggle, useMediaInput } from "./inputs";

export type Original = { reportId: string; title: string; steps: Step[] };

type Phase =
  | { name: "setup" | "picking" | "finishing" }
  | { name: "countdown"; left: number }
  | ({ name: "recording" } & RecorderState);

const canRecord = () =>
  Boolean(navigator.mediaDevices?.getDisplayMedia) &&
  typeof MediaRecorder !== "undefined" &&
  typeof VideoEncoder !== "undefined";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function pickScreen(): Promise<MediaStream> {
  // Stay on this page so the countdown is seen. Missing in Safari and Firefox.
  const controller =
    "CaptureController" in window
      ? new (window.CaptureController as new () => { setFocusBehavior(behavior: string): void })()
      : undefined;
  controller?.setFocusBehavior("no-focus-change");
  return navigator.mediaDevices.getDisplayMedia({
    video: { width: { max: 1920 }, height: { max: 1080 }, frameRate: { max: 24 } },
    audio: true,
    ...{ controller, selfBrowserSurface: "exclude", surfaceSwitching: "include", systemAudio: "include" },
  });
}

function explainScreen(error: unknown): string {
  if (error instanceof DOMException && error.name === "NotAllowedError") {
    return /system/i.test(error.message)
      ? "Your computer is blocking screen recording. Allow it for this browser in your system settings, then try again."
      : "No screen was shared, so nothing was recorded.";
  }
  return "The screen could not be shared. Try again, or pick another window.";
}

const newDraft = (original?: Original): Draft => ({
  id: crypto.randomUUID(),
  reportId: original?.reportId,
  kind: original ? "retake" : "bug",
  title: original?.title ?? "",
  steps: original?.steps.map((s) => ({ id: crypto.randomUUID(), label: s.label, t: null })) ?? [],
  duration: 0,
  createdAt: Date.now(),
});

/** Records a bug, or a retake when it gets the original to repeat. */
export function Recorder({ original }: { original?: Original }) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>({ name: "setup" });
  const [notice, setNotice] = useState<string | null>(null);
  const supported = useSyncExternalStore(() => () => {}, canRecord, () => true);
  const mic = useMediaInput("mic", true);
  const cam = useMediaInput("cam", false);
  const session = useRef<Session>(null);
  const screen = useRef<MediaStream>(null);
  const mounted = useRef(false);
  const [floating, setFloating] = useState<Window | null>(null);

  // Leaving the page ends the recording. What was recorded waits on the home page.
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      session.current?.stop();
      screen.current?.getTracks().forEach((t) => t.stop());
      closeFloating();
    };
  }, []);

  const busy = phase.name === "recording" || phase.name === "finishing";
  useEffect(() => {
    if (!busy) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  function onEnd(draft: Draft, reason: EndReason) {
    session.current = null;
    closeFloating();
    if (!mounted.current) return;
    if (reason === "storage" && draft.duration < 2) {
      setNotice("This browser could not store the recording. Free some disk space, or leave private browsing.");
      setPhase({ name: "setup" });
      return;
    }
    router.push(`/edit/${draft.id}${reason === "stopped" ? "" : `?ended=${reason}`}`);
  }

  async function start() {
    setNotice(null);
    setPhase({ name: "picking" });
    let picked: MediaStream;
    // Both need this click, and the window uses it up, so the screen goes first.
    const picking = pickScreen();
    const opened = openFloating(setFloating);
    try {
      picked = await picking;
    } catch (error) {
      void opened.then(closeFloating); // it may still be on its way
      setNotice(explainScreen(error));
      setPhase({ name: "setup" });
      return;
    }
    screen.current = picked;
    const [track] = picked.getVideoTracks();
    // Ask the browser not to clear recordings when space runs low.
    void navigator.storage?.persist?.();

    for (let left = 3; left > 0; left--) {
      // Cancel, "Stop sharing" and leaving the page all end the track.
      if (!mounted.current || track.readyState === "ended") break;
      setPhase({ name: "countdown", left });
      await wait(1000);
    }
    if (!mounted.current || track.readyState === "ended") {
      picked.getTracks().forEach((t) => t.stop());
      closeFloating();
      if (mounted.current) setPhase({ name: "setup" });
      return;
    }

    const draft = newDraft(original);
    setPhase({ name: "recording", draft, elapsed: 0, paused: false });
    try {
      session.current = startRecording({
        draft,
        screen: picked,
        mic: mic.stream,
        cam: cam.stream,
        onChange: (state) => setPhase({ name: "recording", ...state }),
        onEnd,
      });
    } catch (error) {
      console.error(error);
      picked.getTracks().forEach((t) => t.stop());
      closeFloating();
      setNotice("The recording did not start. Reload the page and try again.");
      setPhase({ name: "setup" });
    }
  }

  function stop() {
    session.current?.stop();
    setPhase({ name: "finishing" });
  }

  const steps =
    phase.name === "recording"
      ? phase.draft.steps
      : (original?.steps.map((s) => ({ ...s, t: null })) ?? []);
  const nextStep = original ? steps.findIndex((s) => s.t === null) : -1;

  const live = phase.name === "recording" && (
    <Live
      phase={phase}
      markLabel={nextStep >= 0 ? `Mark: ${steps[nextStep].label}` : "Mark step"}
      canMark={!original || nextStep >= 0}
      sound={mic.stream ? "Microphone on" : "Microphone off"}
      picture={cam.stream ? "camera on" : "camera off"}
      session={session}
      onStop={stop}
    />
  );

  return (
    <div className={`mx-auto px-5 pb-16 ${original ? "max-w-6xl" : "max-w-3xl"}`}>
      <Header locked={busy} />
      {floating &&
        createPortal(
          <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-panel p-4 text-center">
            {live ||
              (phase.name === "countdown" ? (
                <p className="text-7xl font-semibold tabular-nums">{phase.left}</p>
              ) : (
                <p className="text-muted">
                  {phase.name === "finishing"
                    ? "Finishing your recording…"
                    : "Your controls stay here while you record."}
                </p>
              ))}
          </div>,
          floating.document.body,
        )}
      <main className={original ? "grid gap-8 pt-2 lg:grid-cols-[minmax(0,1fr)_20rem]" : "pt-2"}>
        {!supported ? (
          <Message
            title="Recording needs a computer"
            action={
              <Link href="/" className="btn btn-primary">
                See your reports
              </Link>
            }
          >
            This browser cannot record a screen. Open Retake in Chrome or Edge on a computer.
          </Message>
        ) : (
          <div>
            <section
              aria-label="Recorder"
              className={`relative flex min-h-104 flex-col items-center justify-center gap-6 overflow-hidden rounded-3xl border-2 bg-panel px-6 py-10 text-center ${
                original ? "border-accent" : "border-ink"
              }`}
            >
              {phase.name === "recording" ? (
                live
              ) : phase.name === "countdown" ? (
                <>
                  <p className="text-muted">Recording starts in</p>
                  <p role="timer" aria-live="assertive" className="text-9xl font-semibold tabular-nums">
                    {phase.left}
                  </p>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => screen.current?.getTracks().forEach((t) => t.stop())}
                  >
                    Cancel
                  </button>
                </>
              ) : phase.name === "finishing" ? (
                <p role="status" className="text-muted">
                  Finishing your recording…
                </p>
              ) : (
                <>
                  <div>
                    <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                      {original ? "Record the retake" : "Record a bug"}
                    </h1>
                    <p className="mx-auto mt-3 max-w-md text-muted text-balance">
                      {original
                        ? `Do the same steps again for “${original.title}”.`
                        : "Show what goes wrong. Mark the steps while you record, or right after."}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary min-h-13 px-6 text-lg"
                    disabled={phase.name === "picking"}
                    onClick={start}
                  >
                    {phase.name === "picking" ? "Waiting for your screen…" : "Choose a screen and record"}
                  </button>
                  {notice && (
                    <p role="alert" className="max-w-md font-medium">
                      {notice}
                    </p>
                  )}
                </>
              )}
              {cam.stream && (
                <div
                  className="absolute overflow-hidden rounded-full border border-line"
                  style={{
                    height: `${CAM.size * 100}%`,
                    aspectRatio: 1,
                    bottom: `${CAM.margin * 100}%`,
                    left: "1rem",
                  }}
                >
                  <CamPreview stream={cam.stream} />
                </div>
              )}
            </section>

            {(phase.name === "setup" || phase.name === "picking") && (
              <div className="mt-5 flex flex-wrap items-start justify-between gap-x-10 gap-y-3 px-1">
                <Toggle label="Microphone" input={mic}>
                  {mic.stream && <MicLevel stream={mic.stream} />}
                </Toggle>
                <Toggle label="Camera" input={cam} />
                <p className="flex min-h-11 items-center text-sm text-muted">
                  Up to {LIMIT / 60} minutes. Uploaded only when you save it.
                </p>
              </div>
            )}
          </div>
        )}

        {supported && steps.length > 0 && (
          <section aria-label="Steps" className={original ? "" : "mt-8"}>
            <h2 className="mb-3 font-semibold">{original ? "Do these steps again" : "Steps"}</h2>
            <ol className="divide-y divide-line rounded-2xl border border-line bg-panel">
              {steps.map((step, i) => (
                <li
                  key={step.id}
                  aria-current={busy && i === nextStep ? "step" : undefined}
                  className={`flex gap-3 px-4 py-3 ${busy && i === nextStep ? "bg-accent-tint font-semibold" : ""}`}
                >
                  <span className="w-5 shrink-0 text-muted tabular-nums">{i + 1}</span>
                  <span className="min-w-0 flex-1 break-words">{stepName(step, i)}</span>
                  {step.t !== null && (
                    <span className="text-muted tabular-nums">{formatTime(step.t)}</span>
                  )}
                </li>
              ))}
            </ol>
          </section>
        )}
      </main>
    </div>
  );
}

const WARN_AT = 30;

function Live({
  phase,
  markLabel,
  canMark,
  sound,
  picture,
  session,
  onStop,
}: {
  phase: RecorderState;
  markLabel: string;
  canMark: boolean;
  sound: string;
  picture: string;
  session: React.RefObject<Session | null>;
  onStop(): void;
}) {
  const left = LIMIT - phase.elapsed;
  return (
    <>
      <div>
        <p role="status" className="font-medium">
          {phase.paused ? "Paused" : "Recording"}
        </p>
        <p role="timer" className="mt-1 text-7xl font-semibold tracking-tight tabular-nums sm:text-8xl">
          {formatTime(phase.elapsed)}
        </p>
        <p role="status" className="mt-2 min-h-6 text-muted">
          {left <= WARN_AT ? `${Math.ceil(left)} seconds left` : `${sound}, ${picture}`}
        </p>
      </div>
      <div className="flex max-w-full flex-wrap justify-center gap-3">
        <button type="button" className="btn btn-primary min-h-13 px-6 text-lg" onClick={onStop}>
          <span aria-hidden="true" className="size-3 rounded-sm bg-current" />
          Stop
        </button>
        <button
          type="button"
          className="btn btn-secondary min-h-13 max-w-xs px-6 text-lg"
          disabled={!canMark}
          onClick={() => session.current?.mark()}
        >
          <span className="truncate">{canMark ? markLabel : "All steps marked"}</span>
        </button>
        <button
          type="button"
          className="btn btn-secondary min-h-13 px-6 text-lg"
          onClick={() => session.current?.togglePause()}
        >
          {phase.paused ? "Resume" : "Pause"}
        </button>
      </div>
    </>
  );
}
