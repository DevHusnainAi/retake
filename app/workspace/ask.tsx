"use client";

import { useRef } from "react";
import { Dialog } from "@/app/dialog";

/** A button that asks, and says what will happen, before it does anything. */
export function Ask({
  label,
  name,
  ...dialog
}: {
  label: string;
  /** For screen readers, where the label alone does not say what it is about. */
  name?: string;
} & Omit<React.ComponentProps<typeof Dialog>, "ref">) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" aria-label={name} className="btn btn-secondary" onClick={() => ref.current?.showModal()}>
        {label}
      </button>
      <Dialog ref={ref} {...dialog} />
    </>
  );
}
