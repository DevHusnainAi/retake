/** What to do now, in a row of its own under the player. One height, so an answer moves nothing. */
export function NextRow({
  label,
  text,
  problem,
  children,
}: {
  label: string;
  text: React.ReactNode;
  problem?: string | false;
  children?: React.ReactNode;
}) {
  return (
    <section aria-label={label} className="py-4 md:py-5">
      <div className="flex flex-col gap-3 md:min-h-11 md:flex-row md:flex-wrap md:items-center md:justify-center md:gap-x-6">
        <div role="status" className="flex min-h-7 items-center text-pretty">
          {text}
        </div>
        {children && (
          <div className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-1 max-md:[&>.btn]:flex-1">{children}</div>
        )}
      </div>
      {problem && (
        <p role="alert" className="mt-2 text-sm font-semibold md:text-center">
          {problem}
        </p>
      )}
    </section>
  );
}
