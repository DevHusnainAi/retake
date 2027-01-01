"use client";

import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "./icons";
import css from "./message.module.css";

/** The look of every small message. It can have one button. */
export const Message = ({ icon = "check", children }: { icon?: IconName; children: React.ReactNode }) => (
  <div className={css.message}>
    <Icon name={icon} className="size-5" />
    {children}
  </div>
);

/** Long enough to read it twice. */
const STAYS = 4000;
const SAY = "retake:say";

/** Says at the bottom of the window what was just done: "Video deleted". It also stays on the way to another page. */
export const say = (text: string) => dispatchEvent(new CustomEvent(SAY, { detail: text }));

/** The lowest free place in the window, from its bottom: a message never covers something to press. */
function freePlace(message: HTMLElement) {
  const { left, right, height } = message.getBoundingClientRect();
  const taken = [...document.querySelectorAll("a, button, input, textarea, summary")]
    .filter((el) => !message.contains(el))
    .map((el) => el.getBoundingClientRect())
    .filter((box) => box.width > 0 && box.left < right + 8 && box.right > left - 8);
  for (let bottom = 20; bottom < innerHeight - height; bottom += 8) {
    const low = innerHeight - bottom;
    if (!taken.some((box) => box.top < low + 8 && box.bottom > low - height - 8)) return bottom;
  }
  return 20;
}

/** Where say() shows it. Once, in the layout. Always there, or a screen reader does not read the first one. */
export function Said() {
  const [said, setSaid] = useState<{ text: string; id: number }>();
  const [isOpen, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const hear = (event: Event) => {
      setSaid({ text: (event as CustomEvent<string>).detail, id: event.timeStamp });
      setOpen(true);
    };
    addEventListener(SAY, hear);
    return () => removeEventListener(SAY, hear);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const el = box.current!;
    const place = () => (el.style.bottom = `${freePlace(el)}px`);
    // Also when another page comes, or this one moves.
    const watcher = new ResizeObserver(place);
    watcher.observe(document.body);
    document.addEventListener("scrollend", place);
    const timer = setTimeout(() => setOpen(false), STAYS);
    return () => {
      watcher.disconnect();
      document.removeEventListener("scrollend", place);
      clearTimeout(timer);
    };
  }, [isOpen, said]);

  return (
    <div ref={box} role="status" className={css.said} data-open={isOpen || undefined}>
      {said && (
        <Message key={said.id}>
          <p>{said.text}</p>
        </Message>
      )}
    </div>
  );
}
