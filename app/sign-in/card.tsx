/** One card in the middle of the window: creating or joining a workspace. */
export function Card({ title, about, children }: { title: string; about?: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby="card" className="w-full max-w-100 md:rounded-2xl md:border md:border-line md:bg-soft md:p-6">
      <h1 id="card" className="title wrap-anywhere">
        {title}
      </h1>
      {about && <p className="mt-1 text-pretty text-muted">{about}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}
