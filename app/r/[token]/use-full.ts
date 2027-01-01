import { useEffect, useState } from "react";

/** How long the controls of full screen stay after the last movement. */
const IDLE = 2500;

/** Full screen for a player. `instead` is for an iPhone, which can only do it with a video itself. */
export function useFull(box: React.RefObject<HTMLElement | null>, playing: boolean, instead: () => void, covers = false) {
  const [full, setFull] = useState(false);

  useEffect(() => {
    const onChange = () => setFull(document.fullscreenElement === box.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, [box]);

  // While it plays in full screen, data-idle on the box takes the controls and the pointer away.
  const hides = (full || covers) && playing;
  useEffect(() => {
    const player = box.current;
    if (!hides || !player) return;
    let timer = 0;
    /** A finger that only brings the controls back does not pause. */
    let swallow = false;
    function wake() {
      clearTimeout(timer);
      player!.removeAttribute("data-idle");
      timer = window.setTimeout(() => player!.setAttribute("data-idle", ""), IDLE);
    }
    function onDown(event: PointerEvent) {
      swallow = event.pointerType === "touch" && player!.hasAttribute("data-idle");
      wake();
    }
    function onClick(event: MouseEvent) {
      if (swallow) event.stopPropagation();
      swallow = false;
    }
    wake();
    const events = ["pointermove", "keydown", "focusin"] as const;
    for (const name of events) document.addEventListener(name, wake, true);
    document.addEventListener("pointerdown", onDown, true);
    player.addEventListener("click", onClick, true);
    return () => {
      clearTimeout(timer);
      player.removeAttribute("data-idle");
      for (const name of events) document.removeEventListener(name, wake, true);
      document.removeEventListener("pointerdown", onDown, true);
      player.removeEventListener("click", onClick, true);
    };
  }, [box, hides]);

  function toggle() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (box.current?.requestFullscreen) box.current.requestFullscreen().catch(console.error);
    else instead();
  }

  return [full, toggle] as const;
}
