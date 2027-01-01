// How much each person may keep. Only for the server.

const MB = 1024 * 1024;
/** The setting is for e2e/storage-limit.mjs, which cannot upload that much. */
export const LIMIT = (Number(process.env.STORAGE_LIMIT_MB) || 250) * MB;

/** The database counts a file without a recording for three hours. A little less, to be sure. */
export const UPLOAD_COUNTS_MS = 2.5 * 60 * 60 * 1000;

/** Rounded up, so that nobody who is full reads that they have room. */
const mb = (bytes: number) => Math.ceil(bytes / MB);

export const usedText = (used: number) => `${mb(used)} of ${mb(LIMIT)} MB used`;

/** The bytes that someone uses, and how many videos those are. */
export type Storage = { used: number; videos: number };

/** For the settings: how much is used, and what still fits, going by how big their own videos are. */
export function storageText({ used, videos }: Storage): [string, string] {
  const fit = used > 0 && videos > 0 ? Math.floor((LIMIT - used) / (used / videos)) : 0;
  const more =
    used >= LIMIT
      ? "No room for another video."
      : videos === 0 || used === 0
        ? ""
        : fit < 1
          ? "Almost full."
          : `About ${fit} more ${fit === 1 ? "video" : "videos"} like yours.`;
  return [`${mb(used)} MB of ${mb(LIMIT)} MB`, more];
}

/** Why a recording of this size cannot be saved, or null when it fits. `own` is whether the room is
 * that of the person who saves. */
export function noRoom(used: number, bytes: number, own: boolean): string | null {
  if (used + bytes <= LIMIT) return null;
  const who = own ? "You have" : "Whoever made this video has";
  const way = own ? "Delete a video that you no longer need" : "Ask them to delete a video that they no longer need";
  return `${who} no room left: ${usedText(used)}, and this recording needs ${mb(bytes)} MB. ${way}, then save again. Your recording stays in this browser.`;
}
