import { saveChunk, type Track } from "./local";
import { LIMIT, markStep } from "./steps";
import type { Draft } from "./types";

export type EndReason = "stopped" | "limit" | "storage";

export type RecorderState = { draft: Draft; elapsed: number; paused: boolean };

export type Session = {
  mark(): void;
  togglePause(): void;
  stop(): void;
};

// VP9 first. On a busy 4-core computer at 1080p VP8 dropped up to a second of frames, VP9 none.
const VIDEO_TYPES = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm", "video/mp4"];
const SOUND_TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];

const DRAIN_MS = 1000;

type Options = {
  draft: Draft;
  /** Stopped when the recording ends. The mic and webcam stay with the caller. */
  screen: MediaStream;
  mic: MediaStream | null;
  cam: MediaStream | null;
  onChange(state: RecorderState): void;
  /** Called once, when every chunk is safely stored. */
  onEnd(draft: Draft, reason: EndReason): void;
};

/** The home page uses this to leave out a draft that another tab is still recording. */
export const draftLock = (id: string) => `draft-${id}`;

/**
 * Records the screen, the sound and the webcam as three files, merged later.
 * - Drawing the webcam onto the screen now would slow down in a hidden tab.
 * - Chrome writes nothing while the screen stands still, and it would hold the
 *   sound back too. On its own the sound gives us a chunk every second.
 */
export function startRecording({ draft, screen, mic, cam, onChange, onEnd }: Options): Session {
  let current = draft;
  let paused = false;
  let ended = false;
  // The clock: time banked before the last pause, plus the time since it started again.
  let banked = 0;
  let runningSince: number | null = null;
  let writes: Promise<unknown> = Promise.resolve();

  const elapsed = () =>
    Math.min(LIMIT, banked + (runningSince === null ? 0 : (performance.now() - runningSince) / 1000));
  const changed = () => onChange({ draft: current, elapsed: elapsed(), paused });

  // Always record the mix, even when it is silent: it never stops, so it gives the
  // recording its true length and checks the time limit.
  const audio = new AudioContext();
  void audio.resume();
  const mix = audio.createMediaStreamDestination();
  for (const stream of [screen, mic]) {
    if (stream?.getAudioTracks().length) audio.createMediaStreamSource(stream).connect(mix);
  }

  function recorder(track: Track, stream: MediaStream, videoBitsPerSecond?: number) {
    const types = track === "sound" ? SOUND_TYPES : VIDEO_TYPES;
    const rec = new MediaRecorder(stream, {
      mimeType: types.find((type) => MediaRecorder.isTypeSupported(type)),
      videoBitsPerSecond,
      // Chrome only: often enough that scrubbing on the edit page feels instant.
      ...{ videoKeyFrameIntervalDuration: 2000 },
    });
    let n = 0;
    rec.ondataavailable = ({ data }) => {
      // Checked here because timers are slowed down in hidden tabs and this is not.
      if (elapsed() >= LIMIT) void end("limit");
      current = { ...current, duration: elapsed() };
      // A still screen keeps its last frame to itself until it is asked for.
      if (track === "sound" && recorders[0].state === "recording") recorders[0].requestData();
      if (data.size === 0) return;
      const write = saveChunk(current, track, n++, data).catch((error) => {
        console.error(error);
        void end("storage");
      });
      writes = Promise.all([writes, write]);
    };
    // Without the webcam the rest goes on.
    if (track !== "cam") rec.onerror = () => void end("stopped");
    return rec;
  }

  const recorders = [
    recorder("screen", new MediaStream(screen.getVideoTracks()), 4_000_000),
    recorder("sound", mix.stream),
  ];
  if (cam) recorders.push(recorder("cam", new MediaStream(cam.getVideoTracks()), 1_000_000));

  const timer = setInterval(changed, 200);

  async function end(reason: EndReason) {
    if (ended) return;
    ended = true;
    clearInterval(timer);
    banked = elapsed();
    runningSince = null;
    current = { ...current, duration: banked };

    // On a busy computer frames queue up in the encoder, and stop() throws them away.
    // Let them through first. makeSeekable() cuts off what is recorded meanwhile.
    if (!paused) await new Promise((resolve) => setTimeout(resolve, DRAIN_MS));

    await Promise.all(
      recorders.map(
        (rec) =>
          new Promise<void>((resolve) => {
            if (rec.state === "inactive") return resolve();
            rec.addEventListener("stop", () => resolve(), { once: true });
            rec.stop();
          }),
      ),
    );
    await writes;
    screen.getTracks().forEach((t) => t.stop());
    void audio.close();
    release();
    onEnd(current, reason);
  }

  // The browser's own "Stop sharing" button, or a closed window.
  screen.getVideoTracks()[0].addEventListener("ended", () => void end("stopped"));

  let release = () => {};
  void navigator.locks?.request(
    draftLock(draft.id),
    () => new Promise<void>((resolve) => (ended ? resolve() : (release = resolve))),
  );

  // Time zero is this call. The "start" event can come half a second later on a
  // busy page, and every step would then point half a second too early.
  const [screenStart, , camStart] = recorders.map((rec) => {
    rec.start(1000);
    return performance.now();
  });
  runningSince = screenStart;
  if (cam) current = { ...current, camOffset: (camStart - screenStart) / 1000 };

  return {
    mark() {
      if (ended) return;
      current = { ...current, steps: markStep(current.steps, elapsed()) };
      changed();
    },
    togglePause() {
      if (ended) return;
      if (paused) {
        for (const rec of recorders) if (rec.state === "paused") rec.resume();
        runningSince = performance.now();
      } else {
        for (const rec of recorders) if (rec.state === "recording") rec.pause();
        banked = elapsed();
        runningSince = null;
      }
      paused = !paused;
      changed();
    },
    stop: () => void end("stopped"),
  };
}
