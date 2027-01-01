import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { startRecording, type EndReason, type RecorderState, type Session } from "@/lib/recorder";
import type { Draft, Playable } from "@/lib/types";
import { closeFloating, floatWhenAway, openFloating } from "./floating";
import { useMediaInput } from "./use-media-input";
import { explainScreen, pickScreen, showsThisPage } from "./screen";

/** The video that is recorded again. */
export type Original = { reportId: string; title: string; video: Playable };

export type Phase =
  | { name: "setup" | "picking" | "finishing" }
  | { name: "countdown"; left: number }
  | ({ name: "recording" } & RecorderState);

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
  const mic = useMediaInput("mic");
  const cam = useMediaInput("cam");
  const session = useRef<Session>(null);
  const screen = useRef<MediaStream>(null);
  /** What the page shows of the screen. Null when that would be the page itself. */
  const [preview, setPreview] = useState<MediaStream | null>(null);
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
    if (!mounted.current || track.readyState === "ended") {
      picked.getTracks().forEach((t) => t.stop());
      closeFloating();
      if (mounted.current) setPhase({ name: "setup" });
      return;
    }

    const draft = newDraft(original, workspaceId);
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

  return {
    phase,
    busy,
    notice,
    mic,
    cam,
    session,
    preview,
    floating,
    float: () => openFloating(setFloating, true),
    start,
    /** During the countdown. */
    cancel: () => screen.current?.getTracks().forEach((t) => t.stop()),
    stop,
  };
}
