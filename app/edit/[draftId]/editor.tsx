"use client";

import { useEffect, useState } from "react";
import { realCut } from "@/lib/cut";
import { getDraft } from "@/lib/local";
import type { Draft, Sender } from "@/lib/types";
import { loadClip, type Clip } from "./clip";
import { NoClip, type Reason } from "./no-clip";
import { RetakeReview } from "./retake-review";
import { Review } from "./review";

export function Editor({
  draftId,
  sender,
  videos,
  ended,
}: {
  draftId: string;
  sender: Sender | null;
  videos: boolean;
  ended?: string;
}) {
  const [loaded, setLoaded] = useState<{ draft: Draft; clip: Clip } | { draft?: Draft; reason: Reason }>({ reason: "loading" });

  useEffect(() => {
    let live = true;
    let clip: Clip | undefined;
    const free = () => {
      if (!clip) return;
      URL.revokeObjectURL(clip.screenUrl);
      if (clip.cam) URL.revokeObjectURL(clip.cam.url);
    };
    let draft: Draft | undefined;
    (async () => {
      draft = await getDraft(draftId);
      if (!draft) {
        if (live) setLoaded({ reason: "missing" });
        return;
      }
      clip = (await loadClip(draft)) ?? undefined;
      if (!live) return free();
      if (!clip) return setLoaded({ draft, reason: "empty" });
      // A step marked in the very last moment can land just past the final frame.
      const { duration } = clip;
      const steps = draft.steps.map((s) => ({ ...s, t: s.t && Math.min(s.t, duration) }));
      // So can a cut from before a reload.
      const cut = draft.cut && realCut({ ...draft.cut, to: Math.min(draft.cut.to, duration) }, duration);
      setLoaded({ draft: { ...draft, duration, steps, cut }, clip });
    })().catch((error) => {
      console.error(error);
      if (live) setLoaded({ draft, reason: "failed" });
    });
    return () => {
      live = false;
      free();
    };
  }, [draftId]);

  if ("reason" in loaded) return <NoClip {...loaded} />;
  const recorded = { draft: loaded.draft, clip: loaded.clip, ended };
  return loaded.draft.kind === "retake" ? <RetakeReview {...recorded} /> : <Review {...recorded} sender={sender} videos={videos} />;
}
