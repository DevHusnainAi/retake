"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Header, Message } from "@/app/header";
import { StepMark } from "@/app/marks";
import { CAM, formatTime, stepName } from "@/lib/steps";
import { canFloat } from "./floating";
import { CamPreview } from "./inputs";
import { Count, Live } from "./live";
import { canRecord } from "./screen";
import { Inputs, Setup } from "./setup";
import { useRecorder, type Original } from "./use-recorder";

/** Records a bug, or a retake when it gets the original to repeat. */
export function Recorder({ original, workspaceId }: { original?: Original; workspaceId?: string }) {
  const supported = useSyncExternalStore(() => () => {}, canRecord, () => true);
  const { phase, busy, notice, mic, cam, session, floating, float, start, cancel, stop } = useRecorder(original, workspaceId);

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
    <>
      <Header locked={busy} />
      {floating &&
        createPortal(
          <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-3 text-center">
            {live ||
              (phase.name === "countdown" ? (
                <Count left={phase.left} />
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
      <main
        className={`col pt-2 pb-12 ${
          original ? "grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_22rem]" : ""
        }`}
      >
        {!supported ? (
          <div className="pt-[8svh]">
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
          </div>
        ) : (
          <div>
            <section
              aria-label="Recorder"
              className={`frame relative flex min-h-[min(34rem,62svh)] flex-col items-center justify-center gap-8 px-5 py-10 text-center ${
                original ? "after" : ""
              }`}
            >
              {phase.name === "recording" ? (
                <>
                  {live}
                  {!floating && canFloat() && (
                    <button
                      type="button"
                      className="link text-sm text-muted"
                      onClick={float}
                    >
                      Float these controls
                    </button>
                  )}
                </>
              ) : phase.name === "countdown" ? (
                <>
                  <p className="text-lg text-muted">Recording starts in</p>
                  <p role="timer" aria-live="assertive">
                    <Count left={phase.left} />
                  </p>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={cancel}
                  >
                    Cancel
                  </button>
                </>
              ) : phase.name === "finishing" ? (
                <p role="status" className="text-lg text-muted">
                  Finishing your recording…
                </p>
              ) : (
                <Setup
                  title={original?.title}
                  picking={phase.name === "picking"}
                  notice={notice}
                  onStart={start}
                />
              )}
              {cam.stream && (
                <div
                  className="absolute overflow-hidden rounded-full border-3 border-ink"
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
              <Inputs mic={mic} cam={cam} />
            )}
          </div>
        )}

        {supported && steps.length > 0 && (
          <section aria-label="Steps" className={original ? "" : "mt-8"}>
            <h2 className="mb-2 text-lg font-bold">{original ? "Do these steps again" : "Steps"}</h2>
            <ol className="-mx-2">
              {steps.map((step, i) => (
                <li
                  key={step.id}
                  aria-current={busy && i === nextStep ? "step" : undefined}
                  className={`flex gap-3 rounded-xl px-2 py-2.5 ${busy && i === nextStep ? "bg-soft font-bold" : ""}`}
                >
                  <StepMark number={i + 1} reached={step.t !== null} />
                  <span className="min-w-0 flex-1 wrap-anywhere">{stepName(step, i)}</span>
                  {step.t !== null && (
                    <span className="text-sm leading-6 text-muted">{formatTime(step.t)}</span>
                  )}
                </li>
              ))}
            </ol>
          </section>
        )}
      </main>
    </>
  );
}
