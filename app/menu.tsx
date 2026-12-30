"use client";

/** One row of a menu: a button or a link. */
export const ROW = "tap flex min-h-tap w-full items-center gap-2.5 rounded-xl px-3 text-sm text-left whitespace-nowrap";

/** A button in the top bar and the menu under it. The browser closes it on Escape and on a press beside it. */
export function Menu({
  ref,
  id,
  label,
  picture,
  className = "",
  children,
}: {
  /** The menu itself, to close it. */
  ref: React.RefObject<HTMLDivElement | null>;
  id: string;
  label: string;
  /** In the button. */
  picture: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  /** Under the button, because it lies above the whole page. */
  function place(event: React.MouseEvent<HTMLButtonElement>) {
    const { bottom, right } = event.currentTarget.getBoundingClientRect();
    Object.assign(ref.current!.style, {
      top: `${bottom + 4}px`,
      right: `${document.documentElement.clientWidth - right}px`,
    });
  }

  return (
    <>
      <button
        type="button"
        aria-label={label}
        popoverTarget={id}
        onClick={place}
        className="tap grid size-tap place-items-center rounded-xl"
      >
        {picture}
      </button>
      <div ref={ref} id={id} popover="auto" className={`pop fixed inset-auto min-w-40 p-1 ${className}`}>
        {children}
      </div>
    </>
  );
}
