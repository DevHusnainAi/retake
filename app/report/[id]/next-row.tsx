import { LocalTime } from "@/app/local-time";

/** What to do now. Beside each other below one video, and below each other in a card. The same parts
 * every time, so an answer moves nothing. */
export function NextRow({
  label,
  title,
  at,
  about,
  problem,
  children,
}: {
  label: string;
  title: string;
  /** When that happened. */
  at?: number;
  about: string;
  problem?: string | false;
  /** The buttons, the main one first. */
  children?: React.ReactNode;
}) {
  return (
    <section aria-label={label} className="next">
      <div role="status" className="min-w-0">
        <h2 className="flex flex-wrap items-baseline gap-x-3">
          <span className="words">{title}</span>
          {at !== undefined && (
            <span className="text-muted">
              <LocalTime ms={at} />
            </span>
          )}
        </h2>
        <p className="text-pretty text-muted">{about}</p>
      </div>
      {children && <div className="flex flex-wrap items-center gap-3 max-md:[&>.btn]:flex-1">{children}</div>}
      {problem && (
        <p role="alert" className="w-full text-sm font-semibold">
          {problem}
        </p>
      )}
    </section>
  );
}
