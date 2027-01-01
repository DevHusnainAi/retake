"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Header, Message } from "@/app/header";
import { canFloat } from "./floating";
import { Count, LiveStatus, LiveWindow, type LiveProps } from "./live";
import { LiveBar } from "./live-bar";
import { canRecord } from "./screen";
import { Setup } from "./setup";
import { Stage } from "./stage";
import { Steps } from "./steps";
import { useRecorder, type Original } from "./use-recorder";

/** Records a bug, or a retake when it gets the original to repeat. */
export function Recorder({ original, workspaceId }: { original?: Original; workspaceId?: string }) {
  const supported = useSyncExternalStore(() => () => {}, canRecord, () => true);
  const { phase, busy, notice, mic, cam, session, preview, floating, float, start, cancel, stop } =
    useRecorder(original, workspaceId);

  if (!supported) {
    return (
      <>
        <Header />
        <main className="col middle">
          <Message
            title="Recording needs a computer"
            action={
              <Link href="/" className="btn btn-primary">
                See your videos
              </Link>
            }
          >
            This browser cannot record a screen. Open Retake in Chrome or Edge on a computer.
          </Message>
        </main>
      </>
    );
  }

  const steps =
    phase.name === "recording"
      ? phase.draft.steps
      : (original?.steps.map((s) => ({ ...s, t: null })) ?? []);
  const next = original ? steps.findIndex((s) => s.t === null) : -1;
  const live: LiveProps | null =
    phase.name === "recording"
      ? {
          phase,
          markLabel: !original ? "Mark step" : next >= 0 ? `Mark: ${steps[next].label}` : null,
          inputs: `${mic.stream ? "Microphone on" : "Microphone off"}, ${cam.stream ? "camera on" : "camera off"}`,
          session,
          onStop: stop,
        }
      : null;

  return (
    <>
      <Header locked={busy} />
      {floating &&
        createPortal(
          <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-3 text-center">
            {live ? (
              <LiveWindow {...live} />
            ) : phase.name === "countdown" ? (
              <Count left={phase.left} />
            ) : (
              <p className="text-muted">
                {phase.name === "finishing"
                  ? "Finishing your recording…"
                  : "Your controls stay here while you record."}
              </p>
            )}
          </div>,
          floating.document.body,
        )}

      {phase.name === "setup" || phase.name === "picking" ? (
        <main className="col middle">
          <div className="flex w-full flex-wrap justify-center gap-x-16 gap-y-10">
            <Setup
              title={original?.title}
              picking={phase.name === "picking"}
              notice={notice}
              mic={mic}
              cam={cam}
              onStart={start}
            />
            {steps.length > 0 && (
              <div className="w-full max-w-md lg:max-w-72 lg:pt-1">
                <Steps title="Do these steps again" steps={steps} />
              </div>
            )}
          </div>
        </main>
      ) : (
        <main className="col pt-4 pb-10">
          {/* As wide as the window allows with the bar and the steps still below it. */}
          <section
            aria-label="Recorder"
            className="mx-auto w-full md:max-w-[max(40rem,calc((100svh-17rem)*1.7778))]"
          >
            <Stage phase={phase} preview={preview} cam={cam.stream} isRetake={!!original} onCancel={cancel} />
            {live && (
              <>
                <LiveBar {...live} />
                <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-6 text-sm text-muted">
                  <LiveStatus {...live} />
                  {!floating && canFloat() && (
                    <button type="button" className="link" onClick={float}>
                      Float these controls
                    </button>
                  )}
                </div>
                {steps.length > 0 && <Steps steps={steps} next={next} inRow />}
              </>
            )}
          </section>
        </main>
      )}
    </>
  );
}
