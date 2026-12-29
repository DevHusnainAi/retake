"use client";

import { useEffect, useRef, useState } from "react";

const CONSTRAINTS = {
  mic: { audio: true },
  cam: { video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 30 } } },
} satisfies Record<string, MediaStreamConstraints>;

const NAMES = { mic: "microphone", cam: "camera" };

function explain(kind: keyof typeof NAMES, error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError") return `Your browser is blocking the ${NAMES[kind]}. You can record without it.`;
  if (name === "NotFoundError") return `No ${NAMES[kind]} found. You can record without it.`;
  return `The ${NAMES[kind]} did not start. Another app may be using it. You can record without it.`;
}

export type MediaInput = {
  on: boolean;
  stream: MediaStream | null;
  problem: string | null;
  toggle(): void;
};

export function useMediaInput(kind: keyof typeof CONSTRAINTS, startOn: boolean): MediaInput {
  const [on, setOn] = useState(startOn);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (!on || !navigator.mediaDevices) return;
    let live = true;
    let got: MediaStream | undefined;
    const fail = (error: unknown) => {
      if (!live) return;
      setProblem(explain(kind, error));
      setOn(false);
    };
    navigator.mediaDevices.getUserMedia(CONSTRAINTS[kind]).then((s) => {
      got = s;
      if (!live) return s.getTracks().forEach((t) => t.stop());
      s.getTracks()[0].onended = () => fail(new DOMException("Unplugged", "NotFoundError"));
      setStream(s);
    }, fail);
    return () => {
      live = false;
      got?.getTracks().forEach((t) => t.stop());
      setStream(null);
    };
  }, [kind, on]);

  return {
    on,
    stream,
    problem,
    toggle() {
      setProblem(null);
      setOn(!on);
    },
  };
}

export function Toggle({
  label,
  input,
  children,
}: {
  label: string;
  input: MediaInput;
  children?: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <button
        type="button"
        role="switch"
        aria-checked={input.on}
        onClick={input.toggle}
        className="flex min-h-11 cursor-pointer items-center gap-3 font-medium"
      >
        <span
          aria-hidden="true"
          className={`flex h-6 w-10 shrink-0 items-center rounded-full border-2 p-0.5 transition-colors ${
            input.on ? "border-ink bg-ink" : "border-muted bg-panel"
          }`}
        >
          <span
            className={`size-4 rounded-full transition-transform ${
              input.on ? "translate-x-4 bg-panel" : "bg-muted"
            }`}
          />
        </span>
        {label} {input.on ? "on" : "off"}
      </button>
      <div className="max-w-56 text-sm text-muted">
        {input.problem ? (
          <p role="alert">{input.problem}</p>
        ) : input.on && !input.stream ? (
          <p>Allow it in your browser to use it.</p>
        ) : (
          children
        )}
      </div>
    </div>
  );
}

const QUIET_AFTER = 4000;

/** Moves with your voice, and says so when nothing comes in. */
export function MicLevel({ stream }: { stream: MediaStream }) {
  const bar = useRef<HTMLSpanElement>(null);
  const [quiet, setQuiet] = useState(false);

  useEffect(() => {
    const audio = new AudioContext();
    const analyser = audio.createAnalyser();
    audio.createMediaStreamSource(stream).connect(analyser);
    // Without an earlier click on the page the browser holds the sound back.
    const wake = () => void audio.resume();
    document.addEventListener("pointerdown", wake);

    const samples = new Float32Array(analyser.fftSize);
    let heard = performance.now();
    let frame = 0;
    const draw = () => {
      analyser.getFloatTimeDomainData(samples);
      const loudest = samples.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
      if (loudest > 0.02 || audio.state !== "running") heard = performance.now();
      setQuiet(performance.now() - heard > QUIET_AFTER);
      if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, Math.sqrt(loudest))})`;
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", wake);
      void audio.close();
    };
  }, [stream]);

  return (
    <>
      <span aria-hidden="true" className="mt-1 mb-2 block h-1.5 w-40 overflow-hidden rounded-full bg-line">
        <span ref={bar} className="block h-full origin-left scale-x-0 rounded-full bg-ink" />
      </span>
      {quiet && <p role="status">No sound yet. Say something to test it.</p>}
    </>
  );
}

export function CamPreview({ stream }: { stream: MediaStream }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
  }, [stream]);
  return (
    <video
      ref={video}
      autoPlay
      muted
      playsInline
      aria-label="Your camera"
      className="size-full object-cover"
    />
  );
}
