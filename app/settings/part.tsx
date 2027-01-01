/** One thing to change. On a computer what it is stands beside it. */
export function Part({
  id,
  title,
  about,
  children,
}: {
  /** For a link to only this part. */
  id?: string;
  title: string;
  about: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-label={title}
      className="mt-6 grid gap-4 border-t border-line pt-6 md:grid-cols-[1fr_24rem] md:gap-8"
    >
      <div className="min-w-0">
        <h2 className="text-lg font-bold">{title}</h2>
        <p className="mt-1 text-pretty wrap-anywhere text-muted">{about}</p>
      </div>
      <div>{children}</div>
    </section>
  );
}
