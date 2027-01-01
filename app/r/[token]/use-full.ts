import { useEffect, useState } from "react";

/** Full screen for a player. `instead` is for an iPhone, which can only do it with a video itself. */
export function useFull(box: React.RefObject<HTMLElement | null>, instead: () => void) {
  const [full, setFull] = useState(false);

  useEffect(() => {
    const onChange = () => setFull(document.fullscreenElement === box.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, [box]);

  function toggle() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (box.current?.requestFullscreen) box.current.requestFullscreen().catch(console.error);
    else instead();
  }

  return [full, toggle] as const;
}
