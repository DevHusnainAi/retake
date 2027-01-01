import { useId, useRef, useState } from "react";
import { Icon } from "@/app/icons";
import { Menu, ROW } from "@/app/menu";
import css from "./watch.module.css";

const SPEEDS = [1, 1.25, 1.5, 2];

/** How fast the video plays. */
export function Speed({ onSpeed }: { onSpeed(speed: number): void }) {
  const menu = useRef<HTMLDivElement>(null);
  const [speed, setSpeed] = useState(1);
  return (
    <Menu ref={menu} id={useId()} label={`Speed ${speed}×`} button={css.speed} picture={`${speed}×`}>
      {SPEEDS.map((choice) => (
        <button
          key={choice}
          type="button"
          aria-pressed={choice === speed}
          className={ROW}
          onClick={() => {
            onSpeed(choice);
            setSpeed(choice);
            menu.current?.hidePopover();
          }}
        >
          {choice === 1 ? "Normal" : `${choice}×`}
          {choice === speed && <Icon name="check" className="ml-auto" />}
        </button>
      ))}
    </Menu>
  );
}
