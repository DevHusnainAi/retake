import { useCallback, useRef } from "react";

/** The light of the page is the video. `mix` under 1 lets a cut fade over. */
export function useGlow() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shine = useCallback((video: HTMLVideoElement | null, mix: number) => {
    const paint = canvas.current?.getContext("2d");
    if (!paint || !video?.videoWidth) return;
    paint.globalAlpha = mix;
    paint.drawImage(video, 0, 0, 32, 18);
  }, []);
  return { canvas, shine };
}
