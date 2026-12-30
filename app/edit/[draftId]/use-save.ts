import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { deleteDraft } from "@/lib/local";
import { finalSteps } from "@/lib/steps";
import type { Draft } from "@/lib/types";
import { SaveError, saveRecording } from "@/lib/upload";
import type { Clip } from "./clip";

/** Makes the video, uploads it and opens the report. */
export function useSave(clip: Clip, setNotice: (notice: string | null) => void) {
  const router = useRouter();
  const [progress, setProgress] = useState<{ doing: string; share: number } | null>(null);
  const saving = useRef<AbortController>(null);
  /** The finished video, kept so that trying the upload again does not make it again. */
  const [made, setMade] = useState<Blob | null>(null);

  useEffect(() => () => saving.current?.abort(), []);

  async function save(draft: Draft) {
    setNotice(null);
    const abort = new AbortController();
    saving.current = abort;
    let blob = made;
    try {
      if (!blob) {
        const making = (share: number) => setProgress({ doing: "Making your video", share });
        making(0);
        const { exportMp4 } = await import("@/lib/convert");
        blob = await exportMp4({
          screen: clip.screen,
          cam: clip.cam,
          duration: clip.duration,
          signal: abort.signal,
          onProgress: making,
        });
        setMade(blob);
      }
      const uploading = (share: number) => 
        setProgress({ doing: share < 1 ? "Uploading" : "Finishing…", share });
      uploading(0);
      const reportId = draft.reportId ?? draft.id;
      await saveRecording(
        {
          id: draft.id,
          reportId,
          kind: draft.kind,
          title: draft.title,
          workspaceId: draft.workspaceId,
          // The player can stand a hair past the length that was measured.
          steps: finalSteps(draft.steps).map((s) => ({ ...s, t: Math.min(s.t, clip.duration) })),
          duration: clip.duration,
        },
        blob,
        { signal: abort.signal, onProgress: uploading },
      );
      // It is saved. A leftover draft is only untidy, so it must not look like a failure.
      await deleteDraft(draft.id).catch(console.error);
      if (!abort.signal.aborted) router.replace(`/report/${reportId}`);
    } catch (error) {
      if (abort.signal.aborted) return;
      console.error(error);
      setNotice(
        error instanceof SaveError
          ? error.message
          : blob
            ? "The upload did not work. Your recording is safe in this browser, so nothing is lost."
            : "Making the video did not work. Your recording is still here, so you can try again.",
      );
      setProgress(null);
    }
  }

  return { progress, made: made !== null, save };
}
