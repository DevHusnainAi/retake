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

/**
 * This page is most likely in the picture, and a preview would show itself again and again.
 * The browser does not tell which screen or window it is, so this goes by the shape.
 */
export function showsThisPage(screen: MediaStream): boolean {
  const { displaySurface, width, height } = screen.getVideoTracks()[0].getSettings();
  if (displaySurface !== "monitor" && displaySurface !== "window") return false;
  if (!width || !height) return true;
  const own =
    displaySurface === "monitor"
      ? window.screen.width / window.screen.height
      : window.outerWidth / window.outerHeight;
  return Math.abs(width / height - own) < 0.03;
}

export function explainScreen(error: unknown): string {
  if (error instanceof DOMException && error.name === "NotAllowedError") {
    return /system/i.test(error.message)
      ? "Your computer is blocking screen recording. Allow it for this browser in your system settings, then try again."
      : "No screen was shared, so nothing was recorded. Press “Choose a screen” to try again.";
  }
  return "The screen could not be shared. Try again, or pick another window.";
}
