import type { Video } from "./types";

/** Points a video element at an address or at a video in memory. Returns the clean-up.
 * Call it from an effect, so an error cannot happen before React listens for it. */
export function showVideo(element: HTMLVideoElement, video: Video): () => void {
  if (typeof video === "string") {
    element.src = video;
    return () => {};
  }
  const url = URL.createObjectURL(video);
  element.src = url;
  return () => URL.revokeObjectURL(url);
}

/** Tries a video again. An address stops working after a few hours, and only the page can get a new one. */
export function retryVideo(element: HTMLVideoElement, video: Video) {
  if (typeof video === "string") location.reload();
  else element.load();
}
