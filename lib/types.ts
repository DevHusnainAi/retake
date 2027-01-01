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
  /** Missing for results from before this was kept. */
  verdictAt?: number;
  video: Video;
  /** The address of a picture of the last step, shown until it plays. */
  still?: string;
};

/** The address of a video, or the video itself. */
export type Video = string | Blob;

/** All the player needs. */
export type Playable = Pick<Recording, "steps" | "duration" | "video" | "still">;

export type Report = {
  id: string;
  title: string;
  createdAt: number;
  /** When the developer said it is fixed. The next result clears it. */
  fixClaimedAt: number | null;
  shareToken: string;
  linkOn: boolean;
  /** Null in "Mine". */
  workspaceId: string | null;
  /** The maker's name in the workspace. Null in "Mine". */
  madeBy: string | null;
  /** Whether the reader may delete it and change its link. */
  canManage: boolean;
};

/** A step that may still be waiting for its time, which only happens in retakes. */
export type DraftStep = Omit<Step, "t"> & { t: number | null };

/**
 * A recording that has not been saved as a report yet. Its video sits next to
 * it in small chunks, so a refresh or a crash loses a second at most.
 */
export type Draft = {
  id: string;
  /** Set for retakes only. A bug gets its report when it is saved. */
  reportId?: string;
  /** Where a bug goes. Missing means "Mine". */
  workspaceId?: string;
  kind: Recording["kind"];
  title: string;
  /** A retake starts with every step of the original, all without a time. */
  steps: DraftStep[];
  /** Seconds recorded so far, without pauses. */
  duration: number;
  /** Seconds the webcam started after the screen. Missing without a webcam. */
  camOffset?: number;
  /** What stays of it, when its start or end was cut off. The whole recording is kept until it is shared. */
  cut?: { from: number; to: number };
  createdAt: number;
};

/** Who recorded a video, as anyone with the link sees them. */
export type Sender = { name: string; /** An address that works for a few hours. */ photo: string | null };
