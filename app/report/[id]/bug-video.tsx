"use client";

import { useEffect, useRef, useState } from "react";
import { StepMark } from "@/app/marks";
import { retryVideo, showVideo } from "@/lib/show-video";
import { formatTime } from "@/lib/steps";
import type { Playable } from "@/lib/types";

/** The bug on its own, before there is a retake to compare it with. */
export function BugVideo({ recording, action }: { recording: Playable; action: React.ReactNode }) {
  const { steps } = recording;
  // Kept, so a page refresh that brings a new address does not restart the video.
  const [video] = useState(recording.video);
  const ref = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => showVideo(ref.current!, video), [video]);

  const current = steps.findLastIndex((step) => step.t <= time);

  return (
    // The video is as wide as it can be without being taller than the window.
    <div className="mx-auto grid gap-x-10 gap-y-3 pt-1 lg:max-w-[max(56rem,calc((100svh-7rem)*1.7778+24.5rem))] lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-[auto_1fr]">
      <div className="frame relative self-start lg:row-span-2">
        <video
          ref={ref}
          controls
          playsInline
          preload="auto"
          onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
          onLoadedMetadata={() => setFailed(false)}
          onError={() => setFailed(true)}
          className="block aspect-video w-full"
        />
        {failed && (
          <div
            role="alert"
            className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-background p-4 text-center"
          >
            <p className="text-lg font-bold">This video did not load</p>
            <button type="button" className="btn btn-secondary" onClick={() => retryVideo(ref.current!, video)}>
              Try again
            </button>
          </div>
        )}
      </div>
      {/* On a phone the one thing to do stays in sight, under the steps. */}
      <div className="max-lg:sticky max-lg:bottom-0 max-lg:order-last max-lg:-mx-4 max-lg:bg-background max-lg:px-4 max-lg:py-3 lg:pb-5">
        {action}
      </div>
      {steps.length > 0 && (
        <section aria-label="Steps">
          <h2 className="wide mb-1 text-lg">Steps</h2>
          <ol className="-mx-2">
            {steps.map((step, i) => (
              <li key={step.id}>
                <button
                  type="button"
                  disabled={failed}
                  aria-current={i === current ? "step" : undefined}
                  onClick={() => {
                    ref.current!.currentTime = step.t + 0.001; // never the frame before it
                    setTime(step.t);
                  }}
                  className="flex min-h-11 w-full cursor-pointer items-start gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-soft aria-[current]:font-bold"
                >
                  <StepMark number={i + 1} reached={i <= current} />
                  <span className="min-w-0 wrap-anywhere">{step.label || `Step ${i + 1}`}</span>
                  <span className="ml-auto text-sm leading-6 font-normal text-muted">{formatTime(step.t)}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
