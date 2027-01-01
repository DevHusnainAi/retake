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

/** A video recorded again: compare it with the first video, mark the steps that were not marked while recording, and save it. */
export function RetakeReview({ draft: saved, clip, ended }: { draft: Draft; clip: Clip; ended?: string }) {
  const [steps, setSteps] = useState(saved.steps);
  const [cut, setCut] = useState(saved.cut);
  const draft = { ...saved, steps, cut };
  const { busy, problem, cutFailed, share } = useShare(draft, clip);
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
    saveDraft({ ...saved, steps, cut }).catch((error) => {
      console.error(error);
      setNotice("Your last change could not be stored in this browser.");
    });
  }, [saved, steps, cut]);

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
      draft={draft}
      clip={clip}
      title={steps.some((step) => step.t === null) ? "Mark the steps" : undefined}
      about={`“${draft.title}”, recorded again`}
      name="Share it"
      videos // it has a first video
      ended={ended}
      busy={busy}
      problem={notice ?? problem}
      onCut={setCut}
      onSaveFull={cutFailed ? () => void share({ title: draft.title, full: true }) : undefined}
      onSave={() => {
        if (wrong) {
          setNotice(wrong.text);
          return setSelected(steps[wrong.index].id);
        }
        setNotice(null);
        player.current?.pause();
        void share({ title: draft.title });
      }}
    >
      <h2>Is it the same again?</h2>
      <p className={css.note}>It goes next to the first video, on the same page.</p>
      {first && <FirstVideo video={first} />}
      {steps.length > 0 && (
        <StepList
          steps={steps}
          start={cut?.from ?? 0}
          selected={selected}
          wrong={wrong}
          disabled={busy !== null}
          onGoTo={(step) => {
            setSelected(step.id);
            setNotice(null);
            player.current?.seek(step.t ?? cut?.from ?? 0);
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
