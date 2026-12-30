import "server-only";
import type { Status } from "./report-rules";
import { findShared } from "./reports";
import { STILL_TYPE } from "./still-rules";
import { loadStills } from "./stills";

/** What the preview picture of a share link shows. */
export type Preview = {
  title: string;
  status: Status;
  /** A data address. Null when the picture is missing. */
  before: string | null;
  /** Undefined without a retake. */
  after?: string | null;
};

/** Null when the link is unknown or turned off. */
export async function getPreview(token: string): Promise<Preview | null> {
  const shared = await findShared(token);
  if (!shared) return null;
  const { title, status, bug, retake } = shared;
  const paths = (retake ? [bug, retake] : [bug]).map((recording) => recording.storage_path);
  const [before, after] = (await loadStills(paths)).map((still) => still && `data:${STILL_TYPE};base64,${still}`);
  return { title, status, before, after };
}
