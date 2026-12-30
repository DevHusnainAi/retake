import { LocalTime } from "@/app/local-time";

/** The large word that ends it, with its day. */
export function FixedAnswer({ at }: { at?: number }) {
  return (
    <p className="flex items-baseline gap-3">
      <span className="text-3xl leading-9 font-semibold">Fixed</span>
      {at !== undefined && (
        <span className="text-muted">
          <LocalTime ms={at} />
        </span>
      )}
    </p>
  );
}
