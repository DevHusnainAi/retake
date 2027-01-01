import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { startRecording, type EndReason, type RecorderState, type Session } from "@/lib/recorder";
import type { Draft, Playable } from "@/lib/types";
import { closeFloating, floatWhenAway, openFloating } from "./floating";
import { openDb } from "@/lib/local";
import { useLeaveWarning } from "./use-leave-warning";
import { useMediaInput } from "./use-media-input";
import { explainScreen, pickScreen, showsThisPage } from "./screen";

/** The video that is recorded again. */
export type Original = { reportId: string; title: string; video: Playable };

export type Phase =
  | { name: "setup" | "picking" | "starting" | "finishing" }
  | { name: "countdown"; left: number }
  /** It is stored, and the editor opens once there is a connection. */
  | { name: "offline"; editor: string; /** Tried again by hand. */ again: boolean }
  | ({ name: "recording" } & RecorderState);

/** Asks the server itself: a browser can say that it is online on a network that leads nowhere. */
const reachable = () =>
  fetch("/icon.svg", { method: "HEAD", cache: "no-store", signal: AbortSignal.timeout(8000) }).then(
    () => true,
    () => false,
  );

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const newDraft = (original?: Original, workspaceId?: string): Draft => ({
  id: crypto.randomUUID(),
  reportId: original?.reportId,
  workspaceId,
  kind: original ? "retake" : "bug",
  title: original?.title ?? "",
  steps: original?.video.steps.map((s) => ({ id: crypto.randomUUID(), label: s.label, t: null })) ?? [],
  duration: 0,
  createdAt: Date.now(),
});

/** Everything the recorder does, from choosing a screen to the edit page. */
export function useRecorder(original?: Original, workspaceId?: string) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>({ name: "setup" });
  const [notice, setNotice] = useState<string | null>(null);
  const busy = phase.name === "recording" || phase.name === "finishing";
  const mic = useMediaInput("mic", busy);
  const cam = useMediaInput("cam", busy);
  /** As they are now, for when the recording starts: someone may allow them during the countdown. */
  const inputs = useRef({ mic: mic.stream, cam: cam.stream });
  useEffect(() => {
    inputs.current = { mic: mic.stream, cam: cam.stream };
  }, [mic.stream, cam.stream]);
  /** What is in this recording. */
  const [taken, setTaken] = useState<typeof inputs.current>({ mic: null, cam: null });
  /** This browser does not let us store anything, so a recording would be lost. */
  const [blocked, setBlocked] = useState(false);
  const session = useRef<Session>(null);
  const screen = useRef<MediaStream>(null);
  /** What the page shows of the screen. Null when that would be the page itself. */
  const [preview, setPreview] = useState<MediaStream | null>(null);
  const mounted = useRef(false);
  const [floating, setFloating] = useState<Window | null>(null);

  // Leaving the page ends the recording. What was recorded waits on the home page.
  useEffect(() => {
    mounted.current = true;
    openDb().catch(() => mounted.current && setBlocked(true));
    return () => {
      mounted.current = false;
      session.current?.stop();
      screen.current?.getTracks().forEach((t) => t.stop());
      closeFloating();
    };
  }, []);

  useLeaveWarning(busy);

  // Someone who records a tab and comes back here has the controls on the page, and the window would lie over it.
  const recording = phase.name === "recording";
  useEffect(() => {
    if (recording && screen.current?.getVideoTracks()[0]?.getSettings().displaySurface === "browser") {
      return floatWhenAway(setFloating);
    }
  }, [recording]);

  function onEnd(draft: Draft, reason: EndReason) {
    session.current = null;
    closeFloating();
    if (!mounted.current) return;
    if (reason === "storage" && draft.duration < 2) {
      setNotice("This browser has no room to store a recording. Delete some files on this computer, or leave private browsing. Then try again.");
      setPhase({ name: "setup" });
      return;
    }
    void openEditor(`/edit/${draft.id}${reason === "stopped" ? "" : `?ended=${reason}`}`);
  }

  /** It comes from the server. Without a connection the browser would show its own error page. */
  async function openEditor(editor: string, again = false) {
    const online = await reachable();
    if (!mounted.current) return;
    if (online) router.push(editor);
    else setPhase({ name: "offline", editor, again });
  }

  const editor = phase.name === "offline" ? phase.editor : null;
  useEffect(() => {
    if (!editor) return;
    const timer = setInterval(async () => {
      if ((await reachable()) && mounted.current) router.push(editor);
    }, 3000);
    return () => clearInterval(timer);
  }, [editor, router]);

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
    setPreview(showsThisPage(picked) ? null : picked);
    const [track] = picked.getVideoTracks();
    // Ask the browser not to clear recordings when space runs low.
    void navigator.storage?.persist?.();

    for (let left = 3; left > 0; left--) {
      // Cancel, "Stop sharing" and leaving the page all end the track.
      if (!mounted.current || track.readyState === "ended") break;
      setPhase({ name: "countdown", left });
      await wait(1000);
    }
    // The countdown must be off the screen before the first frame. Starting now would record it: React has not yet
    // taken it away, and what is captured arrives some frames late.
    if (mounted.current && track.readyState !== "ended") {
      setPhase({ name: "starting" });
      await wait(500);
    }
    if (!mounted.current || track.readyState === "ended") {
      picked.getTracks().forEach((t) => t.stop());
      closeFloating();
      if (mounted.current) setPhase({ name: "setup" });
      return;
    }

    const draft = newDraft(original, workspaceId);
    const used = inputs.current;
    setTaken(used);
    setPhase({ name: "recording", draft, elapsed: 0, paused: false });
    try {
      session.current = startRecording({
        draft,
        screen: picked,
        ...used,
        onChange: (state) => setPhase({ name: "recording", ...state }),
        onEnd,
      });
    } catch (error) {
      console.error(error);
      picked.getTracks().forEach((t) => t.stop());
      closeFloating();
      setNotice("The recording did not start. Reload this page, then try again.");
      setPhase({ name: "setup" });
    }
  }

  function stop() {
    session.current?.stop();
    setPhase({ name: "finishing" });
  }

  return {
    phase,
    busy,
    notice,
    mic,
    cam,
    blocked,
    taken,
    session,
    preview,
    floating,
    float: () => openFloating(setFloating, true),
    start,
    openEditor,
    /** During the countdown. */
    cancel: () => screen.current?.getTracks().forEach((t) => t.stop()),
    stop,
  };
}
