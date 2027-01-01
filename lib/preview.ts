import "server-only";
import type { Status } from "./report-rules";
import { findShared } from "./reports";
import { senderOf } from "./sender";
import { STILL_TYPE } from "./still-rules";
import { loadStills } from "./stills";

/** What the preview picture of a share link shows. */
export type Preview = {
  title: string;
  status: Status;
  /** Who it is from. Only for a video without a retake, and null when they never gave a name. */
  sender: string | null;
  /** A data address. Null when the picture is missing. */
  before: string | null;
  /** Undefined without a retake. */
  after?: string | null;
};

/** Null when the link is unknown or turned off. */
export async function getPreview(token: string): Promise<Preview | null> {
  const shared = await findShared(token);
  if (!shared) return null;
  const { title, status, bug, retake, owner, makerName } = shared;
  const paths = (retake ? [bug, retake] : [bug]).map((recording) => recording.storage_path);
  const [stills, sender] = await Promise.all([loadStills(paths), retake ? null : senderOf(owner, makerName)]);
  const [before, after] = stills.map((still) => still && `data:${STILL_TYPE};base64,${still}`);
  return { title, status, sender: sender?.name ?? null, before, after };
}
