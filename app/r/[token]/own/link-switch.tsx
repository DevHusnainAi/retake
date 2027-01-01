import { useState, useTransition } from "react";
import { setLink } from "@/app/actions";
import { Icon } from "@/app/icons";
import type { Report } from "@/lib/types";

/** Turns the link off, or on again. */
export function LinkSwitch({
  report,
  className,
  onDone,
}: {
  report: Report;
  className: string;
  onDone?(): void;
}) {
  const [failed, setFailed] = useState(false);
  const [busy, startTransition] = useTransition();

  const press = () =>
    startTransition(async () => {
      setFailed(false);
      try {
        await setLink(report.id, !report.linkOn);
        onDone?.();
      } catch (error) {
        console.error(error);
        setFailed(true);
      }
    });

  return (
    <>
      <button type="button" className={className} disabled={busy} onClick={press}>
        <Icon name={report.linkOn ? "linkOff" : "link"} className="size-4.5" />
        {busy ? "One moment…" : report.linkOn ? "Turn link off" : "Turn link on"}
      </button>
      {failed && (
        <p role="alert" className="px-3 text-sm font-semibold">
          That did not work. Try again.
        </p>
      )}
    </>
  );
}
