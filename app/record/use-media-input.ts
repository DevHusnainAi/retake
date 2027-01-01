"use client";

import { useEffect, useEffectEvent, useState } from "react";

const CONSTRAINTS = {
  mic: {},
  cam: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 30 } },
} satisfies Record<string, MediaTrackConstraints>;

const NAMES = { mic: "microphone", cam: "camera" };
export type Kind = keyof typeof NAMES;

/** What happened, and what to do. Recording works without either. */
function explain(kind: Kind, error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  const it = NAMES[kind];
  if (name === "NotAllowedError") return `Your browser is blocking the ${it}. Allow it next to the address, then switch it on again. Or record without it.`;
  if (name === "NotFoundError") return `No ${it} found. Connect one, then switch it on again. Or record without it.`;
  return `The ${it} did not start. Close other programs that use it, then switch it on again. Or record without it.`;
}

/** The one they chose the last time in this browser. */
const keyOf = (kind: Kind) => `retake:${kind}`;
function remembered(kind: Kind) {
  try {
    return localStorage.getItem(keyOf(kind));
  } catch {
    return null; // on the server, or storage is off
  }
}

const ask = (kind: Kind, id?: string) => {
  const track = { ...CONSTRAINTS[kind], ...(id && { deviceId: { exact: id } }) };
  return navigator.mediaDevices.getUserMedia(kind === "mic" ? { audio: track } : { video: track });
};
/** The chosen one, or when that is not connected the default. */
async function openInput(kind: Kind, id: string | null) {
  if (!id) return { stream: await ask(kind), isGone: false };
  try {
    return { stream: await ask(kind, id), isGone: false };
  } catch (error) {
    if (!["OverconstrainedError", "NotFoundError"].includes((error as Error).name)) throw error;
    return { stream: await ask(kind), isGone: true };
  }
}

/** Chrome also lists these two, which are one of the others. */
const NOT_ONE = ["", "default", "communications"];
/** Their names are empty until the browser was allowed to use one. */
const listDevices = async (kind: Kind) =>
  (await navigator.mediaDevices.enumerateDevices()).filter(
    (device) => device.kind === (kind === "mic" ? "audioinput" : "videoinput") && device.label && !NOT_ONE.includes(device.deviceId),
  );

export type MediaInput = {
  on: boolean;
  stream: MediaStream | null;
  problem: string | null;
  /** It works, but with another one than they chose. */
  note: string | null;
  devices: MediaDeviceInfo[];
  /** The one in use. */
  device?: MediaDeviceInfo;
  choose(id: string): void;
  toggle(): void;
};

/** `inUse` while it is being recorded: then nothing opens another one by itself. */
export function useMediaInput(kind: Kind, inUse: boolean): MediaInput {
  const [on, setOn] = useState(true);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  /** What to open. Another object opens it again. */
  const [wanted, setWanted] = useState(() => ({ id: remembered(kind), wasLost: false }));

  const onLost = useEffectEvent(() => {
    setStream(null);
    if (!inUse) return setWanted({ ...wanted, wasLost: true });
    setProblem(explain(kind, new DOMException("Unplugged", "NotFoundError")));
    setOn(false);
  });
  const onDevices = useEffectEvent((now: MediaDeviceInfo[]) => {
    setDevices(now);
    // The one they chose is back.
    if (note && !inUse && now.some(({ deviceId }) => deviceId === wanted.id)) setWanted({ id: wanted.id, wasLost: false });
  });

  useEffect(() => {
    if (!on || !navigator.mediaDevices) return;
    let live = true;
    let got: MediaStream | undefined;
    openInput(kind, wanted.id).then(
      async ({ stream: opened, isGone }) => {
        got = opened;
        if (!live) return opened.getTracks().forEach((t) => t.stop());
        opened.getTracks()[0].onended = () => live && onLost();
        setStream(opened);
        setNote(isGone || wanted.wasLost ? `Your ${NAMES[kind]} is not connected. This is another one.` : null);
        const now = await listDevices(kind);
        if (live) setDevices(now);
      },
      (error) => {
        if (!live) return;
        setStream(null);
        setProblem(explain(kind, error));
        setOn(false);
      },
    );
    return () => {
      live = false;
      got?.getTracks().forEach((t) => t.stop());
    };
  }, [kind, on, wanted]);

  useEffect(() => {
    if (!stream) return;
    const look = () => void listDevices(kind).then(onDevices);
    navigator.mediaDevices.addEventListener("devicechange", look);
    return () => navigator.mediaDevices.removeEventListener("devicechange", look);
  }, [kind, stream]);

  const used = stream?.getTracks()[0].getSettings();
  return {
    on,
    stream,
    problem,
    note,
    devices,
    device:
      used && (devices.find(({ deviceId }) => deviceId === used.deviceId) ?? devices.find(({ groupId }) => groupId === used.groupId)),
    choose(id) {
      try {
        localStorage.setItem(keyOf(kind), id);
      } catch {} // then it is only for this time
      setNote(null);
      setWanted({ id, wasLost: false });
    },
    toggle() {
      setProblem(null);
      setNote(null);
      setStream(null);
      setOn(!on);
    },
  };
}
