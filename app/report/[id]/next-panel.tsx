/** The one quiet panel beside the Story: what this person can do next. */
export const NextPanel = ({ children }: { children: React.ReactNode }) => (
  <aside
    aria-label="What is next"
    className="flex flex-col gap-4 rounded-xl border border-line bg-soft p-4 md:p-5 [&>*+*]:border-t [&>*+*]:border-line [&>*+*]:pt-4"
  >
    {children}
  </aside>
);

/** Below two videos: the Story, and what to do next beside it. On a phone that comes first. */
export const Below = ({ next, story }: { next: React.ReactNode; story: React.ReactNode }) => (
  <div className="mt-4 grid items-start gap-6 md:mt-6 lg:grid-cols-[minmax(0,2fr)_minmax(20rem,1fr)] lg:gap-8">
    <div className="lg:order-last">{next}</div>
    {story}
  </div>
);
