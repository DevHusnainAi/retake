/** One question in the middle of the window, like signing in. */
export function Card({ title, about, children }: { title: string; about: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby="card" className="w-full max-w-100 md:rounded-2xl md:border md:border-line md:bg-soft md:p-6">
      <h1 id="card" className="text-2xl font-bold wrap-anywhere">
        {title}
      </h1>
      <p className="mt-1 mb-6 text-pretty text-muted">{about}</p>
      {children}
    </section>
  );
}
