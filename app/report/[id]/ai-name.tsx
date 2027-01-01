/** The name of a key and "AI", so that nobody takes an agent for a person, whatever its key is called. */
export const AiName = ({ name }: { name: string }) => (
  <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold">
    <span className="sr-only">AI, through {name}</span>
    <span aria-hidden="true" className="min-w-0 wrap-anywhere">
      {name}
    </span>
    {/* A tint of the text, because the link page has white cards and the usual background is white there. */}
    <span aria-hidden="true" className="chip bg-current/10">
      AI
    </span>
  </span>
);
