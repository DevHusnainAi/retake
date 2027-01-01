import { useState } from "react";
import { Icon } from "@/app/icons";

/** Asks once more in the same place, because a comment cannot come back. */
export function DeleteButton({ name, onDelete }: { name: string; onDelete(): void }) {
  const [sure, setSure] = useState(false);
  return (
    <button
      type="button"
      aria-label={sure ? `Yes, delete the comment from ${name}` : `Delete the comment from ${name}`}
      className={
        sure
          ? "whitespace-nowrap underline underline-offset-3"
          : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
      }
      onClick={() => (sure ? onDelete() : setSure(true))}
      onBlur={() => setSure(false)}
    >
      {sure ? "Yes, delete" : <Icon name="delete" className="size-4" />}
    </button>
  );
}
