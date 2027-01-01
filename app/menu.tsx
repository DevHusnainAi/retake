"use client";

import css from "./menu.module.css";

/** One row of a menu: a button or a link, with an icon in front. */
export const ROW = css.row;
/** A row that ends something. */
export const ROW_RED = `${css.row} ${css.red}`;
/** Between two groups of rows. */
export const Line = () => <hr className={css.line} />;

/**
 * A button and its menu, which grows out of it. The browser closes it on Escape and on a press beside it. The arrow
 * keys, Home and End go through the rows.
 */
export function Menu({
  ref,
  id,
  label,
  picture,
  button = "grid size-tap place-items-center rounded-xl",
  below = false,
  children,
}: {
  /** The menu itself, to close it. */
  ref: React.RefObject<HTMLDivElement | null>;
  id: string;
  label: string;
  /** In the button. */
  picture: React.ReactNode;
  /** The look of the button. */
  button?: string;
  /** Opens downward wherever it fits there. */
  below?: boolean;
  children: React.ReactNode;
}) {
  /** Next to the button, because it lies above the whole page. Towards the middle of the window, so it fits. */
  function place(opener: HTMLElement) {
    const { top, bottom, left, right } = opener.getBoundingClientRect();
    const { clientWidth: width, clientHeight: height } = document.documentElement;
    const onLeft = left + right < width;
    const onTop = (below && height - bottom >= 240) || top + bottom < height;
    Object.assign(ref.current!.style, {
      top: onTop ? `${bottom + 12}px` : "auto",
      bottom: onTop ? "auto" : `${height - top + 12}px`,
      maxHeight: `${(onTop ? height - bottom : top) - 20}px`,
      left: onLeft ? `${left}px` : "auto",
      right: onLeft ? "auto" : `${width - right}px`,
      transformOrigin: `${onTop ? "top" : "bottom"} ${onLeft ? "left" : "right"}`,
    });
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const menu = ref.current!;
    const opener = menu.previousElementSibling as HTMLButtonElement;
    const rows = [...menu.querySelectorAll<HTMLElement>("a, button:not(:disabled)")];
    const at = rows.indexOf(document.activeElement as HTMLElement);
    const next = { ArrowDown: at + 1, ArrowUp: at < 0 ? -1 : at - 1, Home: 0, End: -1 }[event.key];
    const isOpen = menu.matches(":popover-open");
    if (next === undefined || (!isOpen && !event.key.startsWith("Arrow"))) return;
    event.preventDefault();
    if (!isOpen) opener.click();
    rows.at(next % rows.length)?.focus();
  }

  return (
    <div
      className="contents"
      onKeyDown={onKeyDown}
      // Tab went on to the rest of the page.
      onBlur={({ relatedTarget: next, currentTarget }) => {
        if (next && !currentTarget.contains(next)) ref.current?.hidePopover();
      }}
    >
      <button
        type="button"
        aria-label={label}
        popoverTarget={id}
        onClick={(event) => place(event.currentTarget)}
        className={`tap ${button}`}
      >
        {picture}
      </button>
      <div
        ref={ref}
        id={id}
        popover="auto"
        className={css.menu}
        onToggle={({ newState, currentTarget }) => {
          // After a press on nothing, the focus would start again at the top of the page.
          const lost = document.activeElement === document.body || currentTarget.contains(document.activeElement);
          if (newState === "closed" && lost) (currentTarget.previousElementSibling as HTMLElement).focus({ preventScroll: true });
        }}
      >
        {children}
      </div>
    </div>
  );
}
