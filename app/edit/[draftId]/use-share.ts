import { useRouter } from "next/navigation";
import { ARRIVED } from "@/app/r/[token]/own/arrival";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { linkOf, setSender } from "@/app/sender-actions";
import { realCut, stepsIn, type Cut } from "@/lib/cut";
import { deleteDraft, saveDraft } from "@/lib/local";
import { finalSteps } from "@/lib/steps";
import type { Draft } from "@/lib/types";
import { answered, ensureUser, SaveError, saveRecording } from "@/lib/upload";
import type { Clip } from "./clip";

export type Busy = { doing: string; share: number };
type Making = { cut: Cut; video: Promise<Blob>; share: number; stop: AbortController };

/** What to do after something went wrong that the server did not explain. A reload also brings a new version of the app. */
function whatNext(made: boolean, isCut: boolean, failures: number): string {
  const safe = "Your recording is safe in this browser.";
  if (!navigator.onLine) return `You are offline. ${safe} Connect to the internet, then press “Get the link” again.`;
  if (!made && isCut) return `Cutting the video did not work. ${safe} You can share the full video, or try again.`;
  if (!made) return `Making the video did not work. ${safe} Reload this page, then try again.`;
  if (failures > 1) return `The upload did not work again. ${safe} Reload this page, then try once more.`;
  return `The upload did not work. ${safe} Press “Get the link” to try again.`;
}

/** Makes the video while the person still types, without what they cut off, then uploads it and opens its link. A retake opens the page of its first video. */
export function useShare(draft: Draft, clip: Clip) {
  const router = useRouter();
  const [busy, setBusy] = useState<Busy | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const making = useRef<Making>(null);
  const waits = useRef(false);
  const failures = useRef(0);
  /** The full video can be shared all the same. */
  const [cutFailed, setCutFailed] = useState(false);
  const whole = { from: 0, to: clip.duration };
  const { from, to } = draft.cut ?? whole;

  function make(cut: Cut): Making {
    const stop = new AbortController();
    const now: Making = {
      cut,
      stop,
      share: 0,
      video: import("@/lib/convert").then(({ exportMp4 }) =>
        exportMp4({
          screen: clip.screen,
          cam: clip.cam,
          cut,
          signal: stop.signal,
          onProgress(share) {
            now.share = share;
            if (waits.current) setBusy({ doing: "Getting it ready", share: share / 2 });
          },
        }),
      ),
    };
    now.video.catch(() => {}); // share() says what went wrong
    return now;
  }

  const start = useEffectEvent(() => void (making.current ??= make({ from, to })));
  useEffect(() => {
    // The whole video at once. Another cut makes it again, as soon as the handle stands still.
    const timer = setTimeout(start, from === 0 && to === clip.duration ? 0 : 500);
    return () => {
      clearTimeout(timer);
      making.current?.stop.abort();
      making.current = null;
    };
  }, [clip, from, to]);

  async function share({
    title,
    sender,
    full = false,
  }: {
    title: string;
    /** Of a first video. Without a workspace it goes to "Mine". */
    sender?: { name: string; photo?: File; workspaceId?: string };
    /** Without the cut, after that failed. */
    full?: boolean;
  }) {
    setProblem(null);
    setCutFailed(false);
    // So that the title is still there if the tab closes before the end.
    void saveDraft({ ...draft, title }).catch(console.error); // not awaited: copying needs this press
    if (full) {
      // The cut can be on its way again by itself.
      making.current?.stop.abort();
      making.current = make(whole);
    }
    const { video, cut, stop, share: done } = (making.current ??= make({ from, to }));
    const isCut = realCut(cut, clip.duration) !== undefined;
    waits.current = true;
    setBusy({ doing: "Getting it ready", share: done / 2 });
    let made = false;

    const link = (async () => {
      const blob = await video;
      made = true;
      waits.current = false;
      setBusy({ doing: "Uploading", share: 0.5 });
      if (sender) {
        // First who it is from: a video in a workspace keeps the name its maker has at that moment.
        await answered(ensureUser());
      }
      if (sender?.name) {
        const form = new FormData();
        form.set("name", sender.name);
        if (sender.photo) form.set("photo", sender.photo);
        const named = await answered(setSender(form));
        if ("error" in named) throw new SaveError(named.error);
      }
      const reportId = draft.reportId ?? draft.id;
      await saveRecording(
        {
          id: draft.id,
          reportId,
          kind: draft.kind,
          title,
          workspaceId: sender?.workspaceId,
          // The player can stand a hair past the length that was measured.
          steps: stepsIn(finalSteps(draft.steps), cut),
          duration: cut.to - cut.from,
        },
        blob,
        {
          signal: stop.signal,
          onProgress: (part) => setBusy({ doing: part < 1 ? "Uploading" : "Finishing", share: 0.5 + part / 2 }),
        },
      );
      const token = await answered(linkOf(reportId));
      return token && `/r/${token}`; // null while the link of an earlier video is off
    })();

    // Copying needs this press, and the link comes later, so the clipboard gets a promise of it. Even then a
    // browser can refuse at the end, mostly because the person went to another tab. The video page handles that.
    const text = link.then((path) => {
      if (!path) throw new Error("The link is off");
      return new Blob([location.origin + path], { type: "text/plain" });
    });
    text.catch(() => {});
    const copied = (async () => navigator.clipboard.write([new ClipboardItem({ "text/plain": text })]))().then(
      () => true,
      () => false,
    );

    try {
      const path = await link;
      await deleteDraft(draft.id).catch(console.error);
      // A browser that never answers has not copied.
      const late = new Promise<boolean>((resolve) => setTimeout(resolve, 1000, false));
      const how = (await Promise.race([copied, late])) ? "copied" : "failed";
      // Without a link the page is at its other address, and says that the link is off.
      if (stop.signal.aborted) return;
      if (path) sessionStorage.setItem(ARRIVED, how);
      router.replace(path ?? `/report/${draft.reportId}`);
    } catch (error) {
      if (stop.signal.aborted) return;
      console.error(error);
      waits.current = false;
      if (!made) {
        making.current = null; // make it again next time
        setCutFailed(isCut);
      }
      setProblem(
        error instanceof SaveError
          ? error.message
          : whatNext(made, isCut, ++failures.current),
      );
      setBusy(null);
    }
  }

  return { busy, problem, cutFailed, share };
}
