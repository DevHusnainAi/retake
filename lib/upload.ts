import { finishUpload, startUpload } from "@/app/actions";
import type { NewRecording } from "./report-rules";
import { stillTime } from "./still-rules";

/** An error whose message is meant for the person using Retake. */
export class SaveError extends Error {}

/** The first save makes an account without asking for anything. */
async function ensureUser() {
  const { browserClient } = await import("./supabase/browser");
  const { auth } = browserClient();
  const { data } = await auth.getSession();
  if (data.session) return;
  const { error } = await auth.signInAnonymously();
  if (error) throw error;
}

type Options = {
  /** Stops the upload. Nothing is saved then. */
  signal: AbortSignal;
  /** 1 means that the browser has handed everything over. It still has to arrive and be saved. */
  onProgress(share: number): void;
};

/** fetch() cannot report upload progress, so this is an XMLHttpRequest. */
function put(url: string, video: Blob, { signal, onProgress }: Options): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("PUT", url);
    request.setRequestHeader("content-type", video.type);
    request.upload.onprogress = (event) => onProgress(event.loaded / event.total);
    request.onload = () =>
      request.status < 300 ? resolve() : reject(new Error(`Upload failed: ${request.status}`));
    request.onerror = () => reject(new Error("Upload failed: no connection"));
    request.onabort = () => reject(new Error("Upload stopped"));
    signal.addEventListener("abort", () => request.abort());
    request.send(video);
  });
}

const STILL_MS = 10_000;

/** A small picture of the recording, for previews. */
async function uploadStill(url: string, { steps, duration }: NewRecording, video: Blob) {
  const signal = AbortSignal.timeout(STILL_MS);
  const { makeStill } = await import("./make-still");
  const still = await makeStill(video, stillTime(steps, duration));
  const { ok, status } = await fetch(url, {
    method: "PUT",
    headers: { "content-type": still.type },
    body: still,
    signal,
  });
  if (!ok) throw new Error(`Still not uploaded: ${status}`);
}

/** Safe to call again after any failure: it never saves the same recording twice. */
export async function saveRecording(
  recording: NewRecording,
  video: Blob,
  options: Options,
): Promise<void> {
  await ensureUser();
  const started = await startUpload(recording, video.size);
  if ("error" in started) throw new SaveError(started.error);
  if ("saved" in started) return;
  options.signal.throwIfAborted();
  await put(started.uploadUrl, video, options);
  options.onProgress(1);
  const finished = await finishUpload(recording);
  if ("error" in finished) throw new SaveError(finished.error);
  // Saved. A missing still only makes the previews plainer.
  if (started.stillUrl) await uploadStill(started.stillUrl, recording, video).catch(console.error);
}
