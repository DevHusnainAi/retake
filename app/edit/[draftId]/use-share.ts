import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { linkOf, setSender } from "@/app/sender-actions";
import { deleteDraft, saveDraft } from "@/lib/local";
import { finalSteps } from "@/lib/steps";
import type { Draft } from "@/lib/types";
import { answered, ensureUser, SaveError, saveRecording } from "@/lib/upload";
import type { Clip } from "./clip";

export type Busy = { doing: string; share: number };
type Making = { video: Promise<Blob>; share: number; stop: AbortController };

/** What to do after something went wrong that the server did not explain. A reload also brings a new version of the app. */
function whatNext(made: boolean, failures: number): string {
  const safe = "Your recording is safe in this browser.";
  if (!navigator.onLine) return `You are offline. ${safe} Connect to the internet, then press “Get the link” again.`;
  if (!made) return `Making the video did not work. ${safe} Reload this page, then try again.`;
  if (failures > 1) return `The upload did not work again. ${safe} Reload this page, then try once more.`;
  return `The upload did not work. ${safe} Press “Get the link” to try again.`;
}

/** Makes the video while the person still types, then uploads it and opens its link. A retake opens the page of its first video. */
export function useShare(draft: Draft, clip: Clip) {
  const router = useRouter();
  const [busy, setBusy] = useState<Busy | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const making = useRef<Making>(null);
  const waits = useRef(false);
  const failures = useRef(0);

  function make(): Making {
    const stop = new AbortController();
    const now: Making = {
      stop,
      share: 0,
      video: import("@/lib/convert").then(({ exportMp4 }) =>
        exportMp4({
          screen: clip.screen,
          cam: clip.cam,
          duration: clip.duration,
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

  const started = useRef(make);
  useEffect(() => {
    making.current = started.current();
    return () => making.current?.stop.abort();
  }, []);

  async function share({
    title,
    steps = draft.steps,
    sender,
  }: {
    title: string;
    steps?: Draft["steps"];
    /** Of a first video. Without a workspace it goes to "Mine". */
    sender?: { name: string; photo?: File; workspaceId?: string };
  }) {
    setProblem(null);
    // So that the title is still there if the tab closes before the end.
    void saveDraft({ ...draft, title, steps }).catch(console.error); // not awaited: copying needs this press
    making.current ??= making.current = make();
    const { video, stop, share: done } = making.current;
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
          steps: finalSteps(steps).map((s) => ({ ...s, t: Math.min(s.t, clip.duration) })),
          duration: clip.duration,
        },
        blob,
        {
          signal: stop.signal,
          onProgress: (part) => setBusy({ doing: part < 1 ? "Uploading" : "Finishing", share: 0.5 + part / 2 }),
        },
      );
      return draft.reportId ? `/report/${reportId}` : `/r/${await answered(linkOf(reportId))}`;
    })();

    // Copying needs this press, and the link comes later, so the clipboard gets a promise of it.
    let copied = false;
    try {
      // Who records a retake has the link already.
      if (sender) {
        const text = link.then((path) => new Blob([location.origin + path], { type: "text/plain" }));
        text.catch(() => {});
        void navigator.clipboard.write([new ClipboardItem({ "text/plain": text })]).then(
          () => (copied = true),
          () => {}, // the watch page has a button for it
        );
      }
    } catch {}

    try {
      const path = await link;
      await deleteDraft(draft.id).catch(console.error);
      await new Promise((resolve) => setTimeout(resolve, 150)); // for the clipboard
      if (!stop.signal.aborted) router.replace(copied ? `${path}?copied` : path);
    } catch (error) {
      if (stop.signal.aborted) return;
      console.error(error);
      waits.current = false;
      if (!made) making.current = null; // make it again next time
      setProblem(
        error instanceof SaveError
          ? error.message
          : whatNext(made, ++failures.current),
      );
      setBusy(null);
    }
  }

  return { busy, problem, share };
}
