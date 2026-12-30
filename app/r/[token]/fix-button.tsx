import type { Status } from "@/lib/report-rules";

/** The developer's one button. */
export function FixButton({ status, failed, onFix }: { status: Status; failed: boolean; onFix(): void }) {
  if (status === "fixed" || status === "fix_in") return null;
  return (
    <section aria-label="Your fix">
      <button type="button" className="btn btn-primary w-full min-w-36" onClick={onFix}>
        I fixed it
      </button>
      {failed && (
        <p role="alert" className="mt-2 text-sm font-bold">
          That was not sent. Check your connection and try again.
        </p>
      )}
    </section>
  );
}
