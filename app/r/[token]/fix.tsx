import type { Status } from "@/lib/report-rules";

/** The developer's one button, and what happens around it. */
export function Fix({
  status,
  again,
  failed,
  onFix,
}: {
  status: Exclude<Status, "fixed">;
  /** There is a retake already. */
  again: boolean;
  failed: boolean;
  onFix(): void;
}) {
  return (
    <section aria-label="Your fix" className="flex flex-col gap-3">
      <p role="status" className="text-pretty text-muted">
        {status === "fix_in" ? (
          <>
            <strong className="text-ink">Thank you.</strong> The result will be on this same link.
          </>
        ) : status === "still_broken" ? (
          "Not fixed yet. Press the button when your next fix is live."
        ) : again ? (
          "There is a new recording. The result comes next."
        ) : (
          "Press the button when your fix is live."
        )}
      </p>
      {status !== "fix_in" && (
        <button type="button" className="btn btn-primary w-full" onClick={onFix}>
          I fixed it
        </button>
      )}
      {failed && (
        <p role="alert" className="text-sm font-bold">
          That was not sent. Check your connection and try again.
        </p>
      )}
    </section>
  );
}
