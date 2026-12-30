import { ALL_FORMATS, BlobSource, CanvasSink, Input } from "mediabunny";
import { STILL_TYPE, STILL_WIDTH } from "./still-rules";

/** One small picture of a video, as it looks at `time` seconds. */
export async function makeStill(video: Blob, time: number): Promise<Blob> {
  using input = new Input({ source: new BlobSource(video), formats: ALL_FORMATS });
  const track = await input.getPrimaryVideoTrack();
  if (!track) throw new Error("This video has no picture.");
  const width = Math.min(STILL_WIDTH, await track.getDisplayWidth());
  const frame = await new CanvasSink(track, { width }).getCanvas(time);
  if (!frame) throw new Error("This video has no picture at this time.");

  // Drawn on a canvas of our own, because the sink's can be of either kind.
  const canvas = new OffscreenCanvas(frame.canvas.width, frame.canvas.height);
  canvas.getContext("2d")!.drawImage(frame.canvas, 0, 0);
  return canvas.convertToBlob({ type: STILL_TYPE, quality: 0.85 });
}
