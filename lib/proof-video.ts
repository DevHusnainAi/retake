import {
  ALL_FORMATS,
  AudioSample,
  AudioSampleSink,
  AudioSampleSource,
  BlobSource,
  BufferTarget,
  CanvasSource,
  canEncodeVideo,
  Input,
  Mp4OutputFormat,
  Output,
  Quality,
  UrlSource,
  VideoSampleSink,
  type InputAudioTrack,
  type VideoSample,
} from "mediabunny";
import { loadAacEncoder } from "./convert";
import { AUDIO_BITRATE } from "./steps";
import { pairSteps, SIDES, toVideo, type Segment, type Side } from "./sync";
import type { Playable, Video } from "./types";

// One MP4 with Before and After next to each other, matched step by step like
// the player, for places that cannot show the player: Slack, a ticket, a phone.

const COLOR = {
  page: "#111112",
  /** Around a video that has another shape than its frame. */
  empty: "#1a1a1c",
  text: "#ededee",
  small: "#8e8e93",
  /** Always means "after": solid, fixed. */
  cobalt: "#0047ff",
  onCobalt: "#ffffff",
};
/** How much of the page color covers a side that waits. */
const DIM = 0.35;

const WIDTH = 1920;
const HEIGHT = 1080;
const FRAME_RATE = 24;
/** Seconds that the Fixed ending lasts, and how much of that it takes to fill the frame. */
const ENDING = 1;
const FILLING = 0.35;

const MARGIN = 40;
const GAP = 24;
const FRAME_WIDTH = (WIDTH - 2 * MARGIN - GAP) / 2;
const RADIUS = 20;
/** Everything that is not video, top to bottom. */
const TITLE = 56;
const TITLE_GAP = 44;
const WORD = 56;
const WORD_GAP = 22;
const STEP_GAP = 40;
const STEP = 72;
const NOT_VIDEO = TITLE + TITLE_GAP + WORD + WORD_GAP + STEP_GAP + STEP;

/** Reads this far inside a range, so rounding never shows the frame before or after it. */
const NUDGE = 0.001;
/** A wait shorter than this is not dimmed. It would only flicker. */
const SHORT_WAIT = 0.1;

const NAME = { before: "Before", after: "After" };
const TOO_OLD = "This browser cannot make the video. Try the newest Chrome, Edge or Safari.";
const STOPPED = "Making the video stopped unexpectedly. Please try again.";

type Options = {
  /** The bug's name. */
  title: string;
  before: Playable;
  after: Playable;
  /** Stops at once. The promise then rejects with the signal's reason. */
  signal: AbortSignal;
  onProgress(share: number): void;
};

/** Every error but the signal's own has a message meant for the person using Retake. */
export async function makeProofVideo(options: Options): Promise<Blob> {
  const { signal } = options;
  signal.throwIfAborted();
  const stopped = new Promise<never>((_, reject) =>
    signal.addEventListener("abort", () => reject(signal.reason), { once: true }),
  );
  return Promise.race([render(options), stopped]);
}

async function render({ title, before, after, signal, onProgress }: Options): Promise<Blob> {
  const segments = pairSteps(before, after);
  const last = segments[segments.length - 1];
  const count = Math.ceil((last.start + last.length) * FRAME_RATE);
  const length = count / FRAME_RATE + ENDING;
  const frames = Array.from({ length: count }, (_, i) => {
    const time = i / FRAME_RATE;
    const segment = segments.findLast((s) => s.start <= time)!;
    return { segment, before: look(segment, "before", time), after: look(segment, "after", time) };
  });

  using beforeInput = open(before.video);
  using afterInput = open(after.video);
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target });
  // Wakes up anything that waits for the network, the decoders or the encoder.
  const stop = () => {
    beforeInput.dispose();
    afterInput.dispose();
    void output.cancel().catch(() => {});
  };
  signal.addEventListener("abort", stop, { once: true });

  try {
    const pictures = {
      before: await openPicture(beforeInput, "before", frames.map((f) => f.before.time)),
      after: await openPicture(afterInput, "after", frames.map((f) => f.after.time)),
    };
    const canvas = Object.assign(document.createElement("canvas"), { width: WIDTH, height: HEIGHT });
    const stage = await createStage(canvas, title, segments, pictures);

    const quality = new Quality({ bitrate: Math.min(4_000_000, (120_000_000 * 8) / length) });
    if (!(await canEncodeVideo("avc", { width: WIDTH, height: HEIGHT, quality }))) throw new Error(TOO_OLD);
    const video = new CanvasSource(canvas, { codec: "avc", quality, keyFrameInterval: 2 });
    output.addVideoTrack(video, { frameRate: FRAME_RATE });

    const track = await explain(afterInput.getPrimaryAudioTrack(), notLoaded("after"));
    let sound: AudioSampleSource | null = null;
    if (track && (await track.canDecode())) {
      await loadAacEncoder();
      sound = new AudioSampleSource({ codec: "aac", quality: new Quality({ bitrate: AUDIO_BITRATE }) });
      output.addAudioTrack(sound);
    }
    await explain(output.start(), TOO_OLD);

    const addPicture = async () => {
      const total = count + ENDING * FRAME_RATE;
      for (let i = 0; i < total; i++) {
        signal.throwIfAborted();
        const frame = frames[i];
        if (frame) {
          stage.words(frame.segment);
          for (const side of SIDES) {
            using sample = await pictures[side].next();
            stage.picture(side, sample, frame[side].waiting);
          }
        } else {
          stage.ending((i - count) / FRAME_RATE);
        }
        await explain(video.add(i / FRAME_RATE, 1 / FRAME_RATE), STOPPED);
        onProgress((i + 1) / total);
      }
      video.close();
    };
    await Promise.all([addPicture(), sound && addSound(track!, sound, segments, length)]);
    await explain(output.finalize(), STOPPED);
    return new Blob([target.buffer!], { type: "video/mp4" });
  } catch (error) {
    stop();
    throw error;
  } finally {
    signal.removeEventListener("abort", stop);
  }
}

/** Which moment of one video belongs to a shared time, and whether that side has finished the step. */
function look(segment: Segment, side: Side, shared: number) {
  const { start, end } = segment[side];
  return {
    time: Math.max(0, Math.min(toVideo(segment, side, shared) + NUDGE, end - NUDGE)),
    waiting: segment.length - (end - start) > SHORT_WAIT && shared - segment.start >= end - start,
  };
}

const notLoaded = (side: Side) =>
  `The ${NAME[side]} video could not be loaded. Check your connection, reload the page and try again.`;

async function explain<T>(work: Promise<T>, message: string): Promise<T> {
  try {
    return await work;
  } catch (cause) {
    throw new Error(message, { cause });
  }
}

const open = (video: Video) =>
  new Input({
    formats: ALL_FORMATS,
    source:
      typeof video === "string"
        ? new UrlSource(video, { getRetryDelay: (tries) => (tries > 3 ? null : tries) })
        : new BlobSource(video),
  });

type Picture = { width: number; height: number; next(): Promise<VideoSample | null> };

/** The frames at these times, one after the other. Only a few are ever decoded ahead. */
async function openPicture(input: Input, side: Side, times: number[]): Promise<Picture> {
  const track = await explain(input.getPrimaryVideoTrack(), notLoaded(side));
  if (!track) throw new Error(`The ${NAME[side]} video has no picture.`);
  if (!(await track.canDecode())) throw new Error(TOO_OLD);
  // The first frame can start a moment late. It also covers the time before it.
  const first = await explain(track.getFirstTimestamp(), notLoaded(side));
  const samples = new VideoSampleSink(track).samplesAtTimestamps(times.map((t) => Math.max(t, first)));
  return {
    width: await track.getDisplayWidth(),
    height: await track.getDisplayHeight(),
    next: async () => (await explain(samples.next(), notLoaded(side))).value ?? null,
  };
}

/** The After side's sound, silent while that side waits and during the ending. */
async function addSound(track: InputAudioTrack, out: AudioSampleSource, segments: Segment[], length: number) {
  const rate = await track.getSampleRate();
  const channels = await track.getNumberOfChannels();
  const at = (seconds: number) => Math.round(seconds * rate);
  let written = 0;

  const add = async (sample: AudioSample) => {
    using part = sample;
    part.setTimestamp(written / rate);
    written += part.numberOfFrames;
    await explain(out.add(part), STOPPED);
  };
  const silence = async (until: number) => {
    while (written < until) {
      const size = Math.min(rate, until - written);
      const data = new Float32Array(size * channels);
      await add(
        new AudioSample({ data, format: "f32", numberOfChannels: channels, sampleRate: rate, timestamp: 0 }),
      );
    }
  };

  const samples = new AudioSampleSink(track).samples();
  for (;;) {
    using sample = (await explain(samples.next(), notLoaded("after"))).value ?? null;
    if (!sample) break;
    // Where this piece starts in the After video. One piece can lie across two steps.
    const first = at(sample.timestamp);
    for (const { start, after } of segments) {
      const from = Math.max(first, at(after.start));
      const to = Math.min(first + sample.numberOfFrames, at(after.end));
      if (from >= to) continue;
      await silence(at(start) + from - at(after.start));
      await add(sample.trim(from - first, to - first));
    }
  }
  await silence(at(length));
  out.close();
}

/** Draws onto the canvas. Only what changed since the last frame is drawn again. */
async function createStage(
  canvas: HTMLCanvasElement,
  title: string,
  segments: Segment[],
  pictures: Record<Side, { width: number; height: number }>,
) {
  const ctx = canvas.getContext("2d", { alpha: false })!;
  const text = getComputedStyle(document.body).fontFamily;
  const wide = getComputedStyle(document.documentElement).getPropertyValue("--font-anybody") || "Anybody";
  const font = {
    title: `600 44px ${text}`,
    step: `500 40px ${text}`,
    small: `500 28px ${text}`,
    word: `900 extra-expanded 52px ${wide}`,
    number: `900 extra-expanded 68px ${wide}`,
    ending: `900 extra-expanded 260px ${wide}`,
  };
  // A font that does not load is replaced by the next one in its list.
  const written = title + segments.map((s) => s.label).join("");
  await Promise.allSettled(
    Object.values(font).map((f) => document.fonts.load(f, `${written} Before After Fixed of 0123456789`)),
  );

  // Both frames have the same size: as wide as fits, and as high as the higher video needs.
  const highest = HEIGHT - 2 * MARGIN - NOT_VIDEO;
  const height = Math.min(
    highest,
    Math.max(...SIDES.map((side) => Math.round((FRAME_WIDTH * pictures[side].height) / pictures[side].width))),
  );
  const top = Math.round((HEIGHT - NOT_VIDEO - height) / 2);
  const wordY = top + TITLE + TITLE_GAP + WORD / 2;
  const frameY = wordY + WORD / 2 + WORD_GAP;
  const stepY = frameY + height + STEP_GAP + STEP / 2;
  const left = { before: MARGIN, after: MARGIN + FRAME_WIDTH + GAP };
  const steps = segments.filter((s) => s.step !== null).length;

  const outline = (side: Side) => {
    ctx.beginPath();
    ctx.roundRect(left[side], frameY, FRAME_WIDTH, height, RADIUS);
  };
  /** Writes one line, cut off with "…" where it would get wider than maxWidth. Returns its width. */
  const line = (words: string, x: number, y: number, style: string, color: string, maxWidth = WIDTH) => {
    ctx.font = style;
    ctx.fillStyle = color;
    const fits = cutOff(words, (part) => ctx.measureText(part).width <= maxWidth);
    ctx.fillText(fits, x, y);
    return ctx.measureText(fits).width;
  };

  let shownWords: Segment | null = null;
  const shown: Record<Side, string> = { before: "", after: "" };

  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.fillStyle = COLOR.page;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  line(title, MARGIN, top + TITLE / 2, font.title, COLOR.text, WIDTH - 2 * MARGIN);

  // Hollow: the outline first and the inside over it, so the overlapping parts of a letter never show.
  ctx.font = font.word;
  ctx.lineWidth = 5;
  ctx.strokeStyle = COLOR.text;
  ctx.strokeText(NAME.before, left.before + 2, wordY);
  line(NAME.before, left.before + 2, wordY, font.word, COLOR.page);
  line(NAME.after, left.after, wordY, font.word, COLOR.cobalt);

  return {
    /** The step's number and name. */
    words(segment: Segment) {
      if (segment === shownWords) return;
      shownWords = segment;
      ctx.fillStyle = COLOR.page;
      ctx.fillRect(0, stepY - STEP / 2 - 10, WIDTH, STEP + 20);
      let x = MARGIN;
      let right = WIDTH - MARGIN;
      if (segment.step !== null) {
        x += line(String(segment.step + 1), x, stepY, font.number, COLOR.text) + 28;
        const all = `Step ${segment.step + 1} of ${steps}`;
        ctx.font = font.small;
        right -= ctx.measureText(all).width;
        line(all, right, stepY, font.small, COLOR.small);
        right -= 40;
      }
      line(segment.label, x, stepY, font.step, COLOR.text, right - x);
    },

    picture(side: Side, sample: VideoSample | null, waiting: boolean) {
      const now = `${sample?.timestamp} ${waiting}`;
      if (now === shown[side]) return;
      shown[side] = now;
      const x = left[side];
      ctx.save();
      outline(side);
      ctx.clip();
      ctx.fillStyle = COLOR.empty;
      ctx.fillRect(x, frameY, FRAME_WIDTH, height);
      if (sample) {
        const scale = Math.min(FRAME_WIDTH / sample.displayWidth, height / sample.displayHeight);
        const w = Math.round(sample.displayWidth * scale);
        const h = Math.round(sample.displayHeight * scale);
        sample.draw(ctx, x + Math.round((FRAME_WIDTH - w) / 2), frameY + Math.round((height - h) / 2), w, h);
      }
      if (waiting) {
        ctx.globalAlpha = DIM;
        ctx.fillStyle = COLOR.page;
        ctx.fillRect(x, frameY, FRAME_WIDTH, height);
      }
      ctx.restore();
      outline(side);
      ctx.lineWidth = 4;
      ctx.strokeStyle = side === "after" ? COLOR.cobalt : COLOR.text;
      ctx.stroke();
    },

    /** Cobalt fills the whole frame from left to right, and says Fixed. */
    ending(time: number) {
      const share = Math.min(1, (time + 1 / FRAME_RATE) / FILLING);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, WIDTH * (1 - (1 - share) ** 3), HEIGHT);
      ctx.clip();
      ctx.fillStyle = COLOR.cobalt;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.textAlign = "center";
      line("Fixed", WIDTH / 2, HEIGHT / 2, font.ending, COLOR.onCobalt);
      ctx.restore();
    },
  };
}

/** Never cuts a letter or an emoji in half. */
function cutOff(words: string, fits: (part: string) => boolean): string {
  if (fits(words)) return words;
  const letters = Array.from(new Intl.Segmenter().segment(words), (s) => s.segment);
  let part: string;
  do {
    letters.pop();
    part = `${letters.join("").trimEnd()}…`;
  } while (letters.length > 0 && !fits(part));
  return part;
}
