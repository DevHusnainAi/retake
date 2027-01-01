import { useEffect, useRef, useState } from "react";
import { PlayButton } from "@/app/play-button";
import { saveDraft } from "@/lib/local";
import { LEFT_WORKSPACE } from "@/lib/report-rules";
import { formatTime, markStep, sortSteps, stepName, stepProblem } from "@/lib/steps";
import type { Draft, DraftStep } from "@/lib/types";
import type { Clip } from "./clip";
import { ClipVideo } from "./clip-video";
import { StepList } from "./step-list";
import { Timeline } from "./timeline";
import { useSave } from "./use-save";

export function StepEditor({ initial, clip }: { initial: Draft; clip: Clip }) {
  const [draft, setDraft] = useState(initial);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  /** The step whose name field takes the cursor when it appears. */
  const [naming, setNaming] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { progress, made, save } = useSave(clip, setNotice);
  const video = useRef<HTMLVideoElement>(null);
  const playButton = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLInputElement>(null);

  const { steps } = draft;
  const isRetake = draft.kind === "retake";
  const unmarked = steps.findIndex((s) => s.t === null);
  const needsMark = isRetake ? unmarked >= 0 : steps.length === 0;
  const problem = stepProblem(steps);

  // Every change is kept, so closing the tab here loses nothing.
  useEffect(() => {
    saveDraft(draft).catch((error) => {
      console.error(error);
      setNotice("Your last change could not be stored in this browser.");
    });
  }, [draft]);

  // timeupdate only fires four times a second, too rough for a moving line.
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const tick = () => {
      if (video.current) setTime(video.current.currentTime);
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  function seek(t: number) {
    if (!video.current) return;
    video.current.currentTime = t;
    setTime(t);
  }

  function goTo(step: DraftStep) {
    setSelected(step.id);
    seek(step.t ?? 0);
  }

  function togglePlay() {
    if (!video.current) return;
    if (video.current.paused) void video.current.play();
    else video.current.pause();
  }

  function setSteps(next: Draft["steps"]) {
    setNotice(null);
    setDraft((d) => ({ ...d, steps: next }));
  }

  function mark() {
    const next = markStep(draft.kind, steps, video.current?.currentTime ?? time);
    if (next === steps) return setNotice("There is already a step at this moment.");
    setSteps(next);
    const added = next.find((s) => !steps.includes(s))?.id ?? null;
    setSelected(added);
    // While it plays, leave the focus alone so several steps can be marked in a row.
    setNaming(video.current?.paused ? added : null);
  }

  function move({ id }: DraftStep) {
    const t = video.current?.currentTime ?? time;
    const next = steps.map((s) => (s.id === id ? { ...s, t } : s));
    setSteps(isRetake ? next : sortSteps(next));
  }

  function check() {
    if (!isRetake && !draft.title.trim()) {
      setNotice("Give the video a name first.");
      title.current?.focus();
      return;
    }
    if (needsMark && !isRetake) return setNotice("Mark at least one step first.");
    if (problem) {
      setNotice(problem.text);
      setSelected(steps[problem.index].id);
      return;
    }
    video.current?.pause();
    void save(draft);
  }

  /** Only when they ask for it: the bug was meant for everyone in the workspace. */
  function saveInMine() {
    const mine = { ...draft, workspaceId: undefined };
    setDraft(mine);
    void save(mine);
  }

  const left = notice === LEFT_WORKSPACE;
  const busy = progress !== null;
  return (
    <div className="grid items-start gap-x-8 gap-y-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="lg:col-span-2">
        {isRetake ? (
          <h1 className="title">{steps.length > 0 ? "Mark the steps of your retake" : "Your retake"}</h1>
        ) : (
          <input
            ref={title}
            aria-label="Name of the video"
            placeholder="Name this video"
            value={draft.title}
            disabled={busy}
            maxLength={120}
            onChange={(e) => {
              setNotice(null);
              setDraft((d) => ({ ...d, title: e.target.value }));
            }}
            className="title w-full border-b border-edge bg-transparent pb-2 transition-colors placeholder:text-muted hover:border-ink focus:border-ink focus:outline-none"
          />
        )}
        {isRetake && <p className="mt-1 wrap-anywhere text-muted">{draft.title}</p>}
      </div>

      <div className="min-w-0">
        <ClipVideo
          clip={clip}
          isRetake={isRetake}
          video={video}
          onToggle={togglePlay}
          onTime={setTime}
          onSeeking={() => setNotice(null)}
          onPlaying={(playing) => {
            setPlaying(playing);
            if (playing) setNotice(null);
          }}
        />

        <div className="bar">
          <PlayButton ref={playButton} playing={playing} onClick={togglePlay} disabled={busy} />
          <Timeline
            steps={steps}
            selected={selected}
            time={time}
            duration={clip.duration}
            disabled={busy}
            onGoTo={goTo}
            onSeek={seek}
          />
          <p className="mono text-muted max-lg:ml-auto">
            <span className="font-semibold text-ink">{formatTime(time, true)}</span> /{" "}
            {formatTime(clip.duration)}
          </p>
          {(needsMark || !isRetake) && (
            <div className="actions">
              <button
                type="button"
                className={`btn max-w-full max-lg:w-full lg:max-w-56 ${needsMark ? "btn-primary" : "btn-secondary"}`}
                onClick={mark}
                disabled={busy}
              >
                <span className="truncate">
                  {isRetake ? `Mark: ${stepName(steps[unmarked], unmarked)}` : "Mark step here"}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      <section aria-label="Steps" className="flex flex-col gap-4 rounded-2xl border border-line bg-soft p-4 md:p-5">
        <h2 className="font-semibold">{isRetake && steps.length === 0 ? "Ready to save" : "Steps"}</h2>
        {steps.length === 0 ? (
          <p className="text-muted">
            {isRetake
              ? "It will play side by side with the first video."
              : "No steps yet. Play the video and mark each thing you did."}
          </p>
        ) : (
          <StepList
            steps={steps}
            isRetake={isRetake}
            selected={selected}
            naming={naming}
            time={time}
            problem={problem}
            disabled={busy}
            onSelect={(step) => setSelected(step.id)}
            onGoTo={goTo}
            onNamed={() => playButton.current?.focus()}
            onRename={(step, label) => setSteps(steps.map((s) => (s === step ? { ...s, label } : s)))}
            onMove={move}
            onRemove={(step) => setSteps(steps.filter((s) => s !== step))}
          />
        )}

        {notice && (
          <p role="alert" className="font-bold">
            {notice}
          </p>
        )}
        {busy ? (
          <div role="status" className="py-1">
            <p className="mb-2 flex justify-between font-bold">
              <span>{progress.doing}</span>
              {progress.share < 1 && <span className="mono">{Math.floor(progress.share * 100)}%</span>}
            </p>
            <progress className={`progress block w-full ${progress.share < 1 ? "" : "animate-pulse"}`} value={progress.share} max={1} />
            <p className="mt-2 text-sm text-muted">Keep this tab open.</p>
          </div>
        ) : (
          <button
            type="button"
            className={`btn w-full ${needsMark ? "btn-secondary" : "btn-primary"}`}
            onClick={left ? saveInMine : check}
          >
            {left ? "Save in Mine" : made ? "Try again" : isRetake ? "Save retake" : "Save video"}
          </button>
        )}
      </section>
    </div>
  );
}
