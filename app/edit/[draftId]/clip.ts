import { getTrack } from "@/lib/local";
import type { Draft } from "@/lib/types";

export type Clip = {
  screen: Blob;
  screenUrl: string;
  cam: { blob: Blob; offset: number; url: string } | null;
  duration: number;
};

/** Reads the recorded pieces back and makes them easy to scrub. */
export async function loadClip(draft: Draft): Promise<Clip> {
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
