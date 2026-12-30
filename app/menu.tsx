"use client";

/** One row of a menu: a button or a link. */
export const ROW = "tap flex min-h-tap w-full items-center gap-2.5 rounded-xl px-3 text-sm text-left whitespace-nowrap";

/** A button and its menu. The browser closes it on Escape and on a press beside it. */
export function Menu({
  ref,
  id,
  label,
  picture,
  button = "grid size-tap place-items-center rounded-xl",
  className = "",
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
  className?: string;
  children: React.ReactNode;
}) {
  /** Next to the button, because it lies above the whole page. Towards the middle of the window, so it fits. */
  function place(event: React.MouseEvent<HTMLButtonElement>) {
    const { top, bottom, left, right } = event.currentTarget.getBoundingClientRect();
    const { clientWidth: width, clientHeight: height } = document.documentElement;
    const onLeft = left + right < width;
    const onTop = top + bottom < height;
    Object.assign(ref.current!.style, {
      top: onTop ? `${bottom + 4}px` : "auto",
      bottom: onTop ? "auto" : `${height - top + 4}px`,
      maxHeight: `${(onTop ? height - bottom : top) - 8}px`,
      left: onLeft ? `${left}px` : "auto",
      right: onLeft ? "auto" : `${width - right}px`,
    });
  }

  return (
    <>
      <button
        type="button"
        aria-label={label}
        popoverTarget={id}
        onClick={place}
        className={`tap ${button}`}
      >
        {picture}
      </button>
      <div ref={ref} id={id} popover="auto" className={`pop fixed inset-auto min-w-40 p-1 ${className}`}>
        {children}
      </div>
    </>
  );
}
