// The shared contract between the recorder, the player and storage.

export type Step = {
  id: string;
  label: string;
  /** Seconds from the start of the recording. */
  t: number;
};

export type Recording = {
  id: string;
  reportId: string;
  kind: "bug" | "retake";
  /** A retake's steps line up with the bug's steps by position in this list. */
  steps: Step[];
  /** Seconds. */
  duration: number;
  /** Milliseconds since the epoch, from Date.now(). */
  createdAt: number;
  verdict?: "fixed" | "still_broken";
  blob: Blob;
};

export type Report = {
  id: string;
  title: string;
  /** Milliseconds since the epoch, from Date.now(). */
  createdAt: number;
};
