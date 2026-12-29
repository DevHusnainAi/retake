"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Header, Message } from "@/app/header";
import { StepMark } from "@/app/marks";
import { PlayButton } from "@/app/play-button";
import { deleteDraft, getDraft, getTrack, saveDraft } from "@/lib/local";
import {
  CAM,
  finalSteps,
  formatTime,
  LIMIT,
  markStep,
  sortSteps,
  stepName,
  stepProblem,
} from "@/lib/steps";
import type { Draft } from "@/lib/types";
import { SaveError, saveRecording } from "@/lib/upload";

type Clip = {
  screen: Blob;
  screenUrl: string;
  cam: { blob: Blob; offset: number; url: string } | null;
  duration: number;
};

/** Reads the recorded pieces back and makes them easy to scrub. */
async function loadClip(draft: Draft): Promise<Clip> {
  const { makeSeekable } = await import("@/lib/convert");
  const raw = await getTrack(draft.id, "screen");
  if (!raw) throw new Error("Nothing was recorded.");
  const { blob: screen, duration } = await makeSeekable(raw, await getTrack(draft.id, "sound"), draft.duration);

  // A webcam that failed should not cost anyone their screen recording.
  const rawCam = await getTrack(draft.id, "cam");
  const cam =
    rawCam &&
    (await makeSeekable(rawCam, null, draft.duration).catch((error) => {
      console.error(error);
      return null;
    }));
  return {
    screen,
    duration,
    screenUrl: URL.createObjectURL(screen),
    cam: cam && { blob: cam.blob, offset: draft.camOffset ?? 0, url: URL.createObjectURL(cam.blob) },
  };
}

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
      <main className="mx-auto max-w-7xl px-4 pt-2 pb-12 md:px-5">
        {loaded === "loading" ? (
          <p role="status" className="pt-[8svh] text-lg text-muted">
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

function StepEditor({ initial, clip }: { initial: Draft; clip: Clip }) {
  const router = useRouter();
  const [draft, setDraft] = useState(initial);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  /** The step whose name field takes the cursor when it appears. */
  const [naming, setNaming] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ doing: string; share: number } | null>(null);
  const [ratio, setRatio] = useState(16 / 9);
  const video = useRef<HTMLVideoElement>(null);
  const camVideo = useRef<HTMLVideoElement>(null);
  const playButton = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLInputElement>(null);
  const saving = useRef<AbortController>(null);
  /** The finished video, kept so that trying the upload again does not make it again. */
  const [made, setMade] = useState<Blob | null>(null);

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

  useEffect(() => () => saving.current?.abort(), []);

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

  function syncCam() {
    if (!video.current || !camVideo.current || !clip.cam) return;
    camVideo.current.currentTime = Math.max(0, video.current.currentTime - clip.cam.offset);
  }

  function seek(t: number) {
    if (!video.current) return;
    video.current.currentTime = t;
    setTime(t);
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

  function move(id: string) {
    const t = video.current?.currentTime ?? time;
    const next = steps.map((s) => (s.id === id ? { ...s, t } : s));
    setSteps(isRetake ? next : sortSteps(next));
  }

  async function save() {
    if (!isRetake && !draft.title.trim()) {
      setNotice("Give the bug a name first.");
      title.current?.focus();
      return;
    }
    if (needsMark && !isRetake) return setNotice("Mark at least one step first.");
    if (problem) {
      setNotice(problem.text);
      setSelected(steps[problem.index].id);
      return;
    }
    setNotice(null);
    video.current?.pause();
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
      const uploading = (share: number) => setProgress({ doing: "Uploading", share });
      uploading(0);
      const reportId = draft.reportId ?? draft.id;
      await saveRecording(
        {
          id: draft.id,
          reportId,
          kind: draft.kind,
          title: draft.title,
          // The player can stand a hair past the length that was measured.
          steps: finalSteps(steps).map((s) => ({ ...s, t: Math.min(s.t, clip.duration) })),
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

  const busy = progress !== null;
  return (
    <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="lg:col-span-2">
        {isRetake ? (
          <h1 className="title">Mark the steps of your retake</h1>
        ) : (
          <input
            ref={title}
            aria-label="Name of the bug"
            placeholder="Name this bug"
            value={draft.title}
            disabled={busy}
            maxLength={120}
            onChange={(e) => {
              setNotice(null);
              setDraft((d) => ({ ...d, title: e.target.value }));
            }}
            className="w-full border-b-3 border-ink bg-transparent py-2 text-2xl font-bold placeholder:text-muted focus:border-accent focus:outline-none md:text-3xl"
          />
        )}
        {isRetake && <p className="mt-2 text-lg wrap-anywhere text-muted">{draft.title}</p>}
      </div>

      <div className="min-w-0">
        <div className={`frame flex justify-center ${isRetake ? "after" : ""}`}>
          <div className="relative w-full" style={{ aspectRatio: ratio, maxWidth: `calc(62vh * ${ratio})` }}>
            <video
              ref={video}
              src={clip.screenUrl}
              playsInline
              preload="auto"
              aria-label="Your recording"
              className="size-full cursor-pointer"
              onClick={togglePlay}
              onLoadedMetadata={(e) =>
                setRatio(e.currentTarget.videoWidth / e.currentTarget.videoHeight || 16 / 9)
              }
              // Also covers media keys and other controls that are not ours.
              onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
              onSeeking={(e) => {
                setTime(e.currentTarget.currentTime);
                setNotice(null);
                syncCam();
              }}
              onPlay={() => {
                setPlaying(true);
                setNotice(null);
                syncCam();
                void camVideo.current?.play();
              }}
              onPause={() => {
                setPlaying(false);
                camVideo.current?.pause();
                syncCam();
              }}
            />
            {clip.cam && (
              <video
                ref={camVideo}
                src={clip.cam.url}
                muted
                playsInline
                preload="auto"
                aria-hidden="true"
                className="pointer-events-none absolute rounded-full object-cover"
                style={{
                  height: `${CAM.size * 100}%`,
                  aspectRatio: 1,
                  bottom: `${CAM.margin * 100}%`,
                  left: `${(CAM.margin * 100) / ratio}%`,
                }}
              />
            )}
          </div>
        </div>

        <div className="mt-4 flex items-end gap-4">
          <PlayButton ref={playButton} playing={playing} onClick={togglePlay} disabled={busy} />
          <div className="relative min-w-0 flex-1 pt-8 pb-2">
            {/* Inset by half the thumb, so each number sits right above its moment. */}
            <div className="absolute inset-x-2 top-0 h-6">
              {steps.map(
                (step, i) =>
                  step.t !== null && (
                    <button
                      key={step.id}
                      type="button"
                      tabIndex={-1}
                      aria-label={`Go to ${stepName(step, i)}`}
                      onClick={() => {
                        setSelected(step.id);
                        seek(step.t ?? 0);
                      }}
                      style={{ left: `${(step.t / clip.duration) * 100}%` }}
                      className={`absolute -translate-x-1/2 cursor-pointer rounded-lg ${
                        selected === step.id ? "z-10 outline-2 outline-offset-2 outline-ink" : ""
                      }`}
                    >
                      <StepMark number={i + 1} reached={step.t <= time} />
                    </button>
                  ),
              )}
            </div>
            <input
              type="range"
              aria-label="Position in the recording"
              aria-valuetext={formatTime(time, true)}
              min={0}
              max={clip.duration}
              step={0.1}
              value={time}
              disabled={busy}
              onChange={(e) => seek(Number(e.target.value))}
              style={{ "--share": time / clip.duration } as React.CSSProperties}
              className="slider block w-full cursor-pointer"
            />
          </div>
          <p className="pb-1.5 text-sm text-muted tabular-nums">
            <span className="font-bold text-ink">{formatTime(time, true)}</span> /{" "}
            {formatTime(clip.duration)}
          </p>
        </div>

        {(needsMark || !isRetake) && (
          <button
            type="button"
            className={`btn btn-big mt-5 max-w-full ${needsMark ? "btn-primary" : "btn-secondary"}`}
            onClick={mark}
            disabled={busy}
          >
            <span className="truncate">
              {isRetake ? `Mark: ${stepName(steps[unmarked], unmarked)}` : "Mark step here"}
            </span>
          </button>
        )}
      </div>

      <section aria-label="Steps" className="flex flex-col gap-4">
        {steps.length === 0 ? (
          <p className="rounded-3xl border-2 border-dashed border-muted px-5 py-6 text-muted">
            No steps yet. Play the video and mark each thing you did.
          </p>
        ) : (
          <ol className="-mx-2">
            {steps.map((step, i) => (
              <li
                key={step.id}
                className={`rounded-xl px-2 py-1.5 ${selected === step.id ? "bg-soft" : ""}`}
              >
                <div className="flex items-center gap-3">
                  <StepMark number={i + 1} reached={step.t !== null && step.t <= time} />
                  {isRetake ? (
                    <span className="min-w-0 flex-1 py-2 wrap-anywhere">{stepName(step, i)}</span>
                  ) : (
                    <input
                      aria-label={`Name of step ${i + 1}`}
                      placeholder={`Name step ${i + 1}`}
                      value={step.label}
                      disabled={busy}
                      maxLength={120}
                      autoFocus={step.id === naming}
                      onKeyDown={(e) => {
                        // Named. The next thing to do is play on.
                        if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
                        e.preventDefault(); // or this same key press also starts the video
                        playButton.current?.focus();
                      }}
                      onFocus={() => setSelected(step.id)}
                      onChange={(e) =>
                        setSteps(steps.map((s) => (s === step ? { ...s, label: e.target.value } : s)))
                      }
                      className="min-w-0 flex-1 rounded-md bg-transparent px-1 py-2 placeholder:text-muted"
                    />
                  )}
                  {step.t !== null ? (
                    <button
                      type="button"
                      aria-label={`Go to ${stepName(step, i)} at ${formatTime(step.t, true)}`}
                      className="min-h-9 cursor-pointer rounded px-1 text-sm underline decoration-muted underline-offset-4 hover:decoration-ink"
                      onClick={() => {
                        setSelected(step.id);
                        seek(step.t ?? 0);
                      }}
                    >
                      {formatTime(step.t, true)}
                    </button>
                  ) : (
                    <span className="text-sm text-muted">Not marked</span>
                  )}
                </div>
                {selected === step.id && step.t !== null && (
                  <div className="flex gap-5 pb-1 pl-11 text-sm font-bold">
                    <button
                      type="button"
                      disabled={busy}
                      className="min-h-9 cursor-pointer underline underline-offset-4"
                      onClick={() => move(step.id)}
                    >
                      Move to {formatTime(time, true)}
                    </button>
                    {!isRetake && (
                      <button
                        type="button"
                        disabled={busy}
                        className="min-h-9 cursor-pointer underline underline-offset-4"
                        onClick={() => setSteps(steps.filter((s) => s !== step))}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                )}
                {problem?.index === i && step.t !== null && (
                  <p role="alert" className="pb-2 pl-11 text-sm font-bold">
                    {problem.text}
                  </p>
                )}
              </li>
            ))}
          </ol>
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
              <span className="tabular-nums">{Math.floor(progress.share * 100)}%</span>
            </p>
            <progress className="progress block w-full" value={progress.share} max={1} />
            <p className="mt-2 text-sm text-muted">Keep this tab open.</p>
          </div>
        ) : (
          <button
            type="button"
            className={`btn btn-big w-full ${needsMark ? "btn-secondary" : "btn-primary"}`}
            onClick={save}
          >
            {made ? "Try again" : isRetake ? "Save retake" : "Save bug"}
          </button>
        )}
      </section>
    </div>
  );
}
