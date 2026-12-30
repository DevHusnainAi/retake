import "server-only";
import type { Status } from "./report-rules";
import { findShared } from "./reports";
import { STILL_TYPE } from "./still-rules";
import { signStills } from "./stills";

/** What the preview picture of a share link shows. */
export type Preview = {
  title: string;
  status: Status;
  /** A data address. Null when the picture is missing. */
  before: string | null;
  /** Undefined without a retake. */
  after?: string | null;
};

const MAX_BYTES = 2_000_000;

/** Loads a still, or gives null: a picture that is missing, slow or broken only leaves its frame empty. */
async function load(address: string | null): Promise<string | null> {
  if (!address) return null;
  try {
    const response = await fetch(address, { signal: AbortSignal.timeout(3000), cache: "no-store" });
    if (!response.ok || Number(response.headers.get("content-length")) > MAX_BYTES) return null;
    const bytes = Buffer.from(await response.arrayBuffer());
    return `data:${STILL_TYPE};base64,${bytes.toString("base64")}`;
  } catch (error) {
    console.error(error);
    return null;
  }
}

/** Null when the link is unknown or turned off. */
export async function getPreview(token: string): Promise<Preview | null> {
  const shared = await findShared(token);
  if (!shared) return null;
  const { title, status, bug, retake } = shared;
  const paths = (retake ? [bug, retake] : [bug]).map((recording) => recording.storage_path);
  const [before, after] = await Promise.all((await signStills(paths)).map(load));
  return { title, status, before, after };
}
