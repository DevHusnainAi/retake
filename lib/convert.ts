import {
  ALL_FORMATS,
  BlobSource,
  BufferTarget,
  CanvasSink,
  canEncodeAudio,
  Conversion,
  EncodedAudioPacketSource,
  EncodedPacketSink,
  EncodedVideoPacketSource,
  Input,
  Mp4OutputFormat,
  Output,
  Quality,
  WebMOutputFormat,
  type EncodedPacket,
  type InputVideoTrack,
  type VideoSample,
  type WrappedCanvas,
} from "mediabunny";
import type { Cut } from "./cut";
import { AUDIO_BITRATE, CAM, fitSize, videoBitrate } from "./steps";

const FRAME_RATE = 24;
const MAX_BYTES = 50_000_000;

const open = (blob: Blob) => new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });

/**
 * A MediaRecorder file has no duration and no index, so it cannot be scrubbed.
 * This copies picture and sound into one new file that has both. Nothing is re-encoded.
 * `end` is when the user stopped. The files run on a little longer.
 */
export async function makeSeekable(
  picture: Blob,
  sound: Blob | null,
  end: number,
): Promise<{ blob: Blob; duration: number }> {
  using input = open(picture);
  using soundInput = sound && open(sound);
  const video = await input.getPrimaryVideoTrack();
  if (!video) throw new Error("This recording has no picture.");
  const audio = await soundInput?.getPrimaryAudioTrack();
  const duration = Math.min(
    end,
    Math.max(await input.computeDuration(), (await soundInput?.computeDuration()) ?? 0),
  );

  const format = picture.type.includes("mp4") ? new Mp4OutputFormat() : new WebMOutputFormat();
  const target = new BufferTarget();
  const output = new Output({ format, target });

  const videoCodec = await video.getCodec();
  const videoConfig = await video.getDecoderConfig();
  if (!videoCodec || !videoConfig) throw new Error("This browser cannot read the recording.");
  const videoOut = new EncodedVideoPacketSource(videoCodec);
  output.addVideoTrack(videoOut);

  const audioCodec = await audio?.getCodec();
  const audioConfig = await audio?.getDecoderConfig();
  const audioOut = audioCodec && audioConfig ? new EncodedAudioPacketSource(audioCodec) : null;
  if (audioOut) output.addAudioTrack(audioOut);

  await output.start();

  const copyVideo = async () => {
    let held: EncodedPacket | null = null;
    for await (const packet of new EncodedPacketSink(video).packets()) {
      if (packet.timestamp >= duration) break;
      if (held) await videoOut.add(held, { decoderConfig: videoConfig });
      // The first picture also covers the moment before it arrived.
      held = held ? packet : packet.clone({ timestamp: 0 });
    }
    // A still screen sends no new frames, so hold the last one until the end.
    if (held) {
      const last = held.clone({ duration: Math.max(0, duration - held.timestamp) });
      await videoOut.add(last, { decoderConfig: videoConfig });
    }
    videoOut.close();
  };
  const copyAudio = async () => {
    if (!audio || !audioOut || !audioConfig) return;
    for await (const packet of new EncodedPacketSink(audio).packets()) {
      if (packet.timestamp + packet.duration > duration) break;
      await audioOut.add(packet, { decoderConfig: audioConfig });
    }
    audioOut.close();
  };
  await Promise.all([copyVideo(), copyAudio()]);
  await output.finalize();

  return { blob: new Blob([target.buffer!], { type: format.mimeType }), duration };
}

type ExportOptions = {
  /** Both must come from makeSeekable(). */
  screen: Blob;
  cam: { blob: Blob; offset: number } | null;
  /** What stays of both. */
  cut: Cut;
  signal: AbortSignal;
  onProgress(share: number): void;
};

/** The one conversion: a small MP4 that plays everywhere and starts before it has fully loaded. */
export async function exportMp4(options: ExportOptions): Promise<Blob> {
  if (!(await canEncodeAudio("aac"))) {
    const { registerAacEncoder } = await import("@mediabunny/aac-encoder");
    registerAacEncoder();
  }
  const bitrate = videoBitrate(options.cut.to - options.cut.from);
  const blob = await encode(options, bitrate, 1920, 1080);
  if (blob.size < MAX_BYTES) return blob;

  // Very busy pictures can go over the bitrate. Fewer pixels bring them back under.
  const smaller = await encode(options, Math.floor(bitrate / 2), 1280, 720);
  if (smaller.size < MAX_BYTES) return smaller;
  throw new Error("The video is over 50 MB even after making it smaller.");
}

async function encode(
  { screen, cam, cut, signal, onProgress }: ExportOptions,
  bitrate: number,
  maxWidth: number,
  maxHeight: number,
): Promise<Blob> {
  signal.throwIfAborted();
  using input = open(screen);
  using camInput = cam && open(cam.blob);
  const track = await input.getPrimaryVideoTrack();
  if (!track) throw new Error("This recording has no picture.");
  const size = fitSize(await track.getDisplayWidth(), await track.getDisplayHeight(), maxWidth, maxHeight);

  const camTrack = await camInput?.getPrimaryVideoTrack();
  const overlay = cam && camTrack ? camOverlay(camTrack, cam.offset - cut.from, size) : null;

  const target = new BufferTarget();
  const conversion = await Conversion.init({
    input,
    output: new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target }),
    trim: { start: cut.from, end: cut.to },
    video: {
      ...size,
      fit: "contain", // a window can change shape while it is being recorded
      codec: "avc",
      frameRate: FRAME_RATE,
      keyFrameInterval: 2,
      quality: new Quality({ bitrate }),
      process: overlay?.draw,
    },
    audio: {
      codec: "aac",
      quality: new Quality({ bitrate: AUDIO_BITRATE }),
      sampleRate: 48000,
      forceTranscode: true,
    },
  });
  if (!conversion.isValid || conversion.discardedTracks.length > 0) {
    throw new Error(
      `This browser cannot make the video: ${conversion.discardedTracks.map((t) => t.reason).join(", ")}`,
    );
  }

  const cancel = () => void conversion.cancel();
  signal.addEventListener("abort", cancel);
  conversion.onProgress = onProgress;
  try {
    await conversion.execute();
  } finally {
    signal.removeEventListener("abort", cancel);
    await overlay?.close();
  }
  return new Blob([target.buffer!], { type: "video/mp4" });
}

/**
 * Draws the webcam onto each finished frame. This runs after the frame rate is
 * evened out, so the face keeps moving while the screen stands still.
 * `offset` is where the webcam starts in the new video. Before its start when that was cut off.
 */
function camOverlay(
  track: InputVideoTrack,
  offset: number,
  { width, height }: { width: number; height: number },
) {
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext("2d", { alpha: false })!;
  const d = Math.round((height * CAM.size) / 2) * 2;
  const x = Math.round(height * CAM.margin);
  const y = height - d - x;

  const frames = new CanvasSink(track, { width: d, height: d, fit: "cover", poolSize: 3 }).canvases(Math.max(0, -offset));
  let shown: WrappedCanvas | null = null;
  let next: WrappedCanvas | null | undefined;
  const pull = async () => (await frames.next()).value ?? null;

  return {
    async draw(sample: VideoSample) {
      const t = sample.timestamp - offset;
      if (next === undefined) next = await pull();
      while (next && (!shown || next.timestamp <= t)) {
        shown = next;
        next = await pull();
      }
      sample.draw(ctx, 0, 0, width, height);
      if (shown) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(x + d / 2, y + d / 2, d / 2, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(shown.canvas, x, y);
        ctx.restore();
      }
      return canvas;
    },
    close: () => frames.return(),
  };
}
