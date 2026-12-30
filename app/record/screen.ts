// Choosing what to record.

export const canRecord = () =>
  Boolean(navigator.mediaDevices?.getDisplayMedia) &&
  typeof MediaRecorder !== "undefined" &&
  typeof VideoEncoder !== "undefined";

export function pickScreen(): Promise<MediaStream> {
  // Stay on this page so the countdown is seen. Missing in Safari and Firefox.
  const controller =
    "CaptureController" in window
      ? new (window.CaptureController as new () => { setFocusBehavior(behavior: string): void })()
      : undefined;
  controller?.setFocusBehavior("no-focus-change");
  return navigator.mediaDevices.getDisplayMedia({
    video: { width: { max: 1920 }, height: { max: 1080 }, frameRate: { max: 24 } },
    audio: true,
    ...{ controller, selfBrowserSurface: "exclude", surfaceSwitching: "include", systemAudio: "include" },
  });
}

export function explainScreen(error: unknown): string {
  if (error instanceof DOMException && error.name === "NotAllowedError") {
    return /system/i.test(error.message)
      ? "Your computer is blocking screen recording. Allow it for this browser in your system settings, then try again."
      : "No screen was shared, so nothing was recorded.";
  }
  return "The screen could not be shared. Try again, or pick another window.";
}
