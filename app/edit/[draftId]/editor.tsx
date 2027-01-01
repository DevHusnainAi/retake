"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Header } from "@/app/header";
import { LightPage } from "@/app/light/frame";
import light from "@/app/light/light.module.css";
import { getDraft } from "@/lib/local";
import type { Draft, Sender } from "@/lib/types";
import { loadClip, type Clip } from "./clip";
import { ENDED } from "./ended";
import { Review } from "./review";
import { StepEditor } from "./step-editor";

export function Editor({ draftId, sender, ended }: { draftId: string; sender: Sender | null; ended?: string }) {
  const [loaded, setLoaded] = useState<{ draft: Draft; clip: Clip } | "loading" | "missing" | "broken">(
    "loading",
  );

  useEffect(() => {
    let live = true;
    let clip: Clip | undefined;
    const free = () => {
      if (!clip) return;
      URL.revokeObjectURL(clip.screenUrl);
      if (clip.cam) URL.revokeObjectURL(clip.cam.url);
    };
    (async () => {
      const draft = await getDraft(draftId);
      if (!draft) {
        if (live) setLoaded("missing");
        return;
      }
      clip = await loadClip(draft);
      if (!live) return free();
      // A step marked in the very last moment can land just past the final frame.
      const { duration } = clip;
      const steps = draft.steps.map((s) => ({ ...s, t: s.t && Math.min(s.t, duration) }));
      setLoaded({ draft: { ...draft, duration, steps }, clip });
    })().catch((error) => {
      console.error(error);
      if (live) setLoaded("broken");
    });
    return () => {
      live = false;
      free();
    };
  }, [draftId]);

  if (typeof loaded === "object" && loaded.draft.kind === "bug") {
    return <Review draft={loaded.draft} clip={loaded.clip} sender={sender} ended={ended} />;
  }
  if (typeof loaded === "string") {
    return (
      <LightPage time="noon">
        <main className={light.message} role={loaded === "loading" ? "status" : "alert"}>
          {loaded === "loading" ? (
            <p>Opening your recording…</p>
          ) : (
            <>
              <h1>{loaded === "missing" ? "Nothing left to edit here" : "This recording did not open"}</h1>
              <p>
                {loaded === "missing"
                  ? "This recording was saved or deleted, or it was made in another browser."
                  : "It may have stopped before any video was stored."}
              </p>
              <Link href="/record" className={light.solid}>
                Record a video
              </Link>
            </>
          )}
        </main>
      </LightPage>
    );
  }

  return (
    <>
      <Header />
      <main className="col pt-4 pb-12">
        {ended && ENDED[ended] && (
          <p role="status" className="mb-4">
            {ENDED[ended]}
          </p>
        )}
        <StepEditor initial={loaded.draft} clip={loaded.clip} />
      </main>
    </>
  );
}
