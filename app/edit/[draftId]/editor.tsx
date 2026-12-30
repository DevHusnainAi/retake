"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Header, Message } from "@/app/header";
import { getDraft } from "@/lib/local";
import { LIMIT } from "@/lib/steps";
import type { Draft } from "@/lib/types";
import { loadClip, type Clip } from "./clip";
import { StepEditor } from "./step-editor";

export function Editor({ draftId, ended }: { draftId: string; ended?: string }) {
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

  const home = (
    <Link href="/" className="btn btn-primary">
      See your reports
    </Link>
  );
  return (
    <>
      <Header />
      <main className={`col ${typeof loaded === "string" ? "middle" : "pt-2 pb-12"}`}>
        {loaded === "loading" ? (
          <p role="status" className="text-lg text-muted">
            Opening your recording…
          </p>
        ) : loaded === "missing" ? (
          <Message title="Nothing left to edit here" action={home}>
            This recording was saved or deleted, or it was made in another browser.
          </Message>
        ) : loaded === "broken" ? (
          <Message title="This recording did not open" action={home}>
            It may have stopped before any video was stored. You can delete it from your reports page
            and record again.
          </Message>
        ) : (
          <>
            {ended === "limit" && (
              <p role="status" className="mb-4">
                Recording stopped at the {LIMIT / 60} minute limit. Everything up to there is here.
              </p>
            )}
            {ended === "storage" && (
              <p role="status" className="mb-4">
                Recording stopped because this browser ran out of space. Everything up to there is
                here.
              </p>
            )}
            <StepEditor initial={loaded.draft} clip={loaded.clip} />
          </>
        )}
      </main>
    </>
  );
}
