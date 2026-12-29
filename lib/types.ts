// The shared contract between the recorder, the player and storage.

export type Step = {
  id: string;
  label: string;
  /** Seconds from the start of the recording. */
  t: number;
};

export type Recording = {
  id: string;
  kind: "bug" | "retake";
  /** A retake's steps line up with the bug's steps by position in this list. */
  steps: Step[];
  /** Seconds. */
  duration: number;
  /** Milliseconds since the epoch. */
  createdAt: number;
  verdict?: "fixed" | "still_broken";
  video: Video;
};

/** The address of a video, or the video itself. */
export type Video = string | Blob;

/** All the player needs. */
export type Playable = Pick<Recording, "steps" | "duration" | "video">;

export type Report = {
  id: string;
  title: string;
  createdAt: number;
  /** When the developer said it is fixed. The next result clears it. */
  fixClaimedAt: number | null;
  shareToken: string;
  linkOn: boolean;
};
