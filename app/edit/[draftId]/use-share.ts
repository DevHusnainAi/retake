import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { linkOf, setSender } from "@/app/sender-actions";
import { deleteDraft, saveDraft } from "@/lib/local";
import { finalSteps } from "@/lib/steps";
import type { Draft } from "@/lib/types";
import { answered, ensureUser, SaveError, saveRecording } from "@/lib/upload";
import type { Clip } from "./clip";

type Making = { video: Promise<Blob>; share: number; stop: AbortController };

/** Makes the video while the person still types, then uploads it and opens its link. */
export function useShare(draft: Draft, clip: Clip) {
  const router = useRouter();
  const [busy, setBusy] = useState<{ doing: string; share: number } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const making = useRef<Making>(null);
  const waits = useRef(false);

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
    name,
    photo,
    workspaceId,
  }: {
    title: string;
    name: string;
    photo?: File;
    /** Without one it goes to "Mine". */
    workspaceId?: string;
  }) {
    setProblem(null);
    // So that the title is still there if the tab closes before the end.
    void saveDraft({ ...draft, title }).catch(console.error); // not awaited: copying needs this press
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
      // First who it is from: a video in a workspace keeps the name its maker has at that moment.
      await answered(ensureUser());
      const form = new FormData();
      form.set("name", name);
      if (photo) form.set("photo", photo);
      const named = await answered(setSender(form));
      if ("error" in named) throw new SaveError(named.error);
      await saveRecording(
        {
          id: draft.id,
          reportId: draft.id,
          kind: draft.kind,
          title,
          workspaceId,
          steps: finalSteps(draft.steps).map((s) => ({ ...s, t: Math.min(s.t, clip.duration) })),
          duration: clip.duration,
        },
        blob,
        {
          signal: stop.signal,
          onProgress: (part) => setBusy({ doing: part < 1 ? "Uploading" : "Finishing", share: 0.5 + part / 2 }),
        },
      );
      return `/r/${await answered(linkOf(draft.id))}`;
    })();

    // Copying needs this press, and the link comes later, so the clipboard gets a promise of it.
    let copied = false;
    try {
      const text = link.then((path) => new Blob([location.origin + path], { type: "text/plain" }));
      text.catch(() => {});
      void navigator.clipboard.write([new ClipboardItem({ "text/plain": text })]).then(
        () => (copied = true),
        () => {}, // the watch page has a button for it
      );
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
          : made
            ? "The upload did not work. Your recording is safe in this browser, so try again."
            : "Making the video did not work. Your recording is still here, so try again.",
      );
      setBusy(null);
    }
  }

  return { busy, problem, share };
}
