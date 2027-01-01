"use client";

import { useEffect, useState } from "react";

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

export function useMediaInput(kind: keyof typeof CONSTRAINTS): MediaInput {
  const [on, setOn] = useState(true);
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
