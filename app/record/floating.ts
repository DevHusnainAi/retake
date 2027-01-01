type PictureInPicture = {
  window: Window | null;
  requestWindow(options: {
    width: number;
    height: number;
    preferInitialWindowPlacement?: boolean;
  }): Promise<Window>;
};

// Chrome and Edge only, and not in TypeScript's own types yet.
const api = () =>
  (globalThis as { documentPictureInPicture?: PictureInPicture }).documentPictureInPicture;

export const canFloat = () => Boolean(api());

const SIZE = { width: 440, height: 300 };
const TOO_BIG = "retake-floating-too-big";

function wasTooBig(): boolean {
  try {
    return localStorage.getItem(TOO_BIG) !== null;
  } catch {
    return false; // storage is blocked
  }
}

/**
 * A tiling window manager gives the window a large part of the screen just after it opens, and
 * it would be in the recording. Later changes are the person's own and are left alone.
 */
async function closeIfTooBig(win: Window) {
  const end = performance.now() + 1500;
  do {
    // Looks again and again, because the outer size is still the old one in a resize event.
    // The inner size would be wrong when the page is zoomed.
    await new Promise((resolve) => setTimeout(resolve, 100));
    if (win.outerWidth > SIZE.width * 1.5 || win.outerHeight > SIZE.height * 1.5) {
      win.close();
      try {
        localStorage.setItem(TOO_BIG, "1");
      } catch {} // storage is blocked, so the next recording tries again
      return;
    }
  } while (performance.now() < end);
}

/**
 * Opens a small window that stays on top of other apps. Without one, recording works the same.
 * Opened by hand it stays, whatever its size.
 */
export async function openFloating(
  onChange: (window: Window | null) => void,
  byHand = false,
): Promise<void> {
  if (!byHand && wasTooBig()) return;
  try {
    // Chrome reopens a window at the size a person gave the last one, which could be too big here.
    const win = await api()?.requestWindow({ ...SIZE, preferInitialWindowPlacement: !byHand });
    if (!win) return;
    for (const node of document.querySelectorAll<HTMLLinkElement>("style, link[rel=stylesheet]")) {
      const copy = win.document.importNode(node, true);
      if (node.href) copy.href = node.href; // the full address, because this window has none of its own
      win.document.head.append(copy);
    }
    win.document.documentElement.className = document.documentElement.className;
    win.document.body.className = document.body.className;
    win.document.title = "Retake";
    win.addEventListener("pagehide", () => onChange(null));
    onChange(win);
    if (!byHand) void closeIfTooBig(win);
  } catch (error) {
    console.warn("No floating window:", error);
  }
}

export const closeFloating = () => api()?.window?.close();

/** The window is only there while the person is in another tab. Returns what ends this. */
export function floatWhenAway(onChange: (window: Window | null) => void) {
  const back = () => {
    if (!document.hidden) closeFloating();
  };
  // Leaving is no click, so only this may open it: Chrome asks when a page that uses the camera or microphone is left.
  const onLeave = (handler: (() => void) | null) => {
    try {
      navigator.mediaSession.setActionHandler("enterpictureinpicture" as MediaSessionAction, handler);
    } catch {} // an older browser: the button on the page still opens it
  };
  back();
  onLeave(() => {
    if (!api()?.window) void openFloating(onChange);
  });
  document.addEventListener("visibilitychange", back);
  return () => {
    onLeave(null);
    document.removeEventListener("visibilitychange", back);
  };
}
