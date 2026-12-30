/** The small round mark at the start of something that happened. Solid only for a retake that is fixed. */
export const EventMark = ({ solid = false, children }: { solid?: boolean; children: React.ReactNode }) => (
  <span
    aria-hidden="true"
    className={`grid size-7 place-items-center rounded-full border text-xs font-semibold ${
      solid ? "border-accent bg-accent" : "border-strong bg-raised"
    }`}
  >
    {children}
  </span>
);
