const STEPS = [
  ["Record the bug", "Show it once and mark each step as you go."],
  ["Send the link", "Anyone with it can watch, and say when it is fixed."],
  ["Record a retake", "Repeat the same steps. Both videos play side by side."],
];

/** Until the first bug is fixed. At the bottom of the window, or after the last bug when that is lower. */
export function HowItWorks() {
  return (
    <section aria-label="How it works" className="mt-8 md:mt-auto md:pt-12">
      <ol className="grid gap-x-4 gap-y-6 border-t border-line pt-6 md:grid-cols-3">
        {STEPS.map(([title, text], i) => (
          <li key={title} className="flex gap-3">
            <span className="grid size-6 shrink-0 place-items-center rounded-md bg-raised text-sm font-bold">
              {i + 1}
            </span>
            <div>
              <h2 className="font-semibold">{title}</h2>
              <p className="mt-1 max-w-xs text-balance text-muted">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
