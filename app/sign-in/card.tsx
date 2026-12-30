/** One card in the middle of the window: signing in, or creating and joining a workspace. */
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

/** For a guest with bugs who is about to go to another account. */
export function LoseBugs({ count }: { count: number }) {
  if (count === 0) return null;
  const [bugs, are, them] = count === 1 ? ["bug", "is", "it"] : [`${count} bugs`, "are", "them"];
  return (
    <p role="alert" className="mb-6 text-sm text-pretty">
      The {bugs} you made in this browser {are} not kept under an email. If you sign in to another account
      here, you lose {them}. Create an account to keep {them}.
    </p>
  );
}
