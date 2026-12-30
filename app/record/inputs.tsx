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

/** One row: the name, what comes in, and on or off. A problem gets a line of its own below. */
export function Switch({
  label,
  input,
  note,
  children,
}: {
  label: string;
  input: MediaInput;
  note?: string | null;
  children?: React.ReactNode;
}) {
  const waiting = input.on && !input.stream && "Allow it in your browser to use it.";
  return (
    <div>
      <button
        type="button"
        role="switch"
        aria-label={label}
        aria-checked={input.on}
        onClick={input.toggle}
        className="flex min-h-15 w-full cursor-pointer items-center gap-4 px-4 text-left"
      >
        <span className="flex-1 font-semibold">{label}</span>
        {children}
        <span
          aria-hidden="true"
          className={`flex h-6 w-10 shrink-0 items-center rounded-full p-1 transition-colors ${
            input.on ? "bg-ink" : "bg-track"
          }`}
        >
          <span
            className={`size-4 rounded-full transition-transform ${
              input.on ? "translate-x-4 bg-background" : "bg-ink"
            }`}
          />
        </span>
      </button>
      {input.problem ? (
        <p role="alert" className="px-4 pb-4 text-sm">
          {input.problem}
        </p>
      ) : (
        (waiting || note) && (
          <p role="status" className="px-4 pb-4 text-sm text-muted">
            {waiting || note}
          </p>
        )
      )}
    </div>
  );
}

const QUIET_AFTER = 4000;

/** Moves with your voice, and tells when nothing comes in. */
export function MicLevel({ stream, onQuiet }: { stream: MediaStream; onQuiet(quiet: boolean): void }) {
  const bar = useRef<HTMLSpanElement>(null);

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
      onQuiet(performance.now() - heard > QUIET_AFTER);
      if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, Math.sqrt(loudest))})`;
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", wake);
      void audio.close();
    };
  }, [stream, onQuiet]);

  return (
    <span aria-hidden="true" className="block h-1.5 w-28 overflow-hidden rounded-full bg-track">
      <span ref={bar} className="block h-full origin-left scale-x-0 rounded-full bg-ink" />
    </span>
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
