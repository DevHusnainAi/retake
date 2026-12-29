"use client";

import { useEffect, useRef, useState } from "react";
import type { Recording } from "@/lib/types";

/** The bug on its own, before there is a retake to compare it with. */
export function BugVideo({ recording, action }: { recording: Recording; action: React.ReactNode }) {
  const { blob, steps } = recording;
  const ref = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const url = URL.createObjectURL(blob);
    ref.current!.src = url;
    return () => URL.revokeObjectURL(url);
  }, [blob]);

  const current = steps.findLastIndex((step) => step.t <= time);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="relative">
        <video
          ref={ref}
          controls
          playsInline
          preload="auto"
          onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
          onLoadedMetadata={() => setFailed(false)}
          onError={() => setFailed(true)}
          className="aspect-video w-full rounded-xl bg-panel ring-2 ring-ink"
        />
        {failed && (
          <div
            role="alert"
            className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-xl bg-panel p-4 text-center"
          >
            <p className="font-medium">This video did not load</p>
            <button type="button" className="btn btn-secondary" onClick={() => ref.current?.load()}>
              Try again
            </button>
          </div>
        )}
      </div>
      <div>
        <div className="mb-8 flex">{action}</div>
        {steps.length > 0 && (
          <>
            <h2 className="mb-2 font-semibold">Steps</h2>
            <ol className="-mx-3">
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
                    className="flex min-h-11 w-full cursor-pointer items-baseline gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-panel aria-[current]:bg-panel aria-[current]:font-semibold"
                  >
                    <span className="w-5 shrink-0 text-muted tabular-nums">{i + 1}</span>
                    <span className="min-w-0 break-words">{step.label || `Step ${i + 1}`}</span>
                    <span className="ml-auto text-sm font-normal text-muted tabular-nums">
                      {clock(step.t)}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  );
}

const clock = (t: number) =>
  `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
