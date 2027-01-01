"use client";

import { useEffect, useRef, useState } from "react";
import type { PlayerRef } from "@/app/r/[token]/player";
import { FirstVideo } from "@/app/record/first-video";
import css from "@/app/record/record.module.css";
import { saveDraft } from "@/lib/local";
import { markStep, stepProblem } from "@/lib/steps";
import type { Draft, Playable } from "@/lib/types";
import { findFirstVideo } from "./actions";
import type { Clip } from "./clip";
import { Finish } from "./finish";
import { StepList } from "./step-list";
import { useShare } from "./use-share";

/** A retake: compare it with the first video, mark the steps that were not marked while recording, and save it. */
export function RetakeReview({ draft, clip, ended }: { draft: Draft; clip: Clip; ended?: string }) {
  const { busy, problem, share } = useShare(draft, clip);
  const [steps, setSteps] = useState(draft.steps);
  const [selected, setSelected] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [first, setFirst] = useState<Playable | null>(null);
  const player = useRef<PlayerRef>(null);
  const wrong = stepProblem(steps);

  useEffect(() => {
    if (draft.reportId) findFirstVideo(draft.reportId).then(setFirst, console.error); // saving works without it
  }, [draft.reportId]);

  // Every change is kept, so closing the tab here loses nothing.
  useEffect(() => {
    saveDraft({ ...draft, steps }).catch((error) => {
      console.error(error);
      setNotice("Your last change could not be stored in this browser.");
    });
  }, [draft, steps]);

  function mark() {
    const next = markStep(steps, player.current!.time());
    if (next === steps) return setNotice("There is already a step at this moment.");
    setNotice(null);
    setSteps(next);
    setSelected(steps.find((step) => step.t === null)!.id);
  }

  return (
    <Finish
      ref={player}
      draft={{ ...draft, steps }}
      clip={clip}
      title={steps.some((step) => step.t === null) ? "Mark the steps" : "Ready to save"}
      about={`The retake of “${draft.title}”`}
      name="Save it"
      action="Save retake"
      ended={ended}
      busy={busy}
      problem={notice ?? problem}
      onSave={() => {
        if (wrong) {
          setNotice(wrong.text);
          return setSelected(steps[wrong.index].id);
        }
        setNotice(null);
        player.current?.pause();
        void share({ title: draft.title, steps });
      }}
    >
      <h2>Is it the same again?</h2>
      <p className={css.note}>Your retake goes next to the first video, on the same page.</p>
      {first && <FirstVideo video={first} />}
      {steps.length > 0 && (
        <StepList
          steps={steps}
          selected={selected}
          wrong={wrong}
          disabled={busy !== null}
          onGoTo={(step) => {
            setSelected(step.id);
            setNotice(null);
            player.current?.seek(step.t ?? 0);
          }}
          onMark={mark}
          onMove={({ id }) => {
            const t = player.current!.time();
            setNotice(null);
            setSteps(steps.map((step) => (step.id === id ? { ...step, t } : step)));
          }}
        />
      )}
    </Finish>
  );
}
