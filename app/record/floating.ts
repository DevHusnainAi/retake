type PictureInPicture = {
  window: Window | null;
  requestWindow(options: { width: number; height: number }): Promise<Window>;
};

// Chrome and Edge only, and not in TypeScript's own types yet.
const api = () =>
  (globalThis as { documentPictureInPicture?: PictureInPicture }).documentPictureInPicture;

/** Opens a small window that stays on top of other apps. Without one, recording works the same. */
export async function openFloating(onChange: (window: Window | null) => void): Promise<void> {
  try {
    const win = await api()?.requestWindow({ width: 440, height: 300 });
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
  } catch (error) {
    console.warn("No floating window:", error);
  }
}

export const closeFloating = () => api()?.window?.close();
