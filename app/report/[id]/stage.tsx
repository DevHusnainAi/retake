import type { Side } from "@/lib/sync";

// The one stage of the home page, the report and the share page. Its look is in app/globals.css.

export const NAME = { before: "Before", after: "After" };

export const Stage = (props: React.ComponentProps<"div">) => <div className="stage" {...props} />;

export function StageSide({
  side,
  tools,
  children,
  ...section
}: {
  side: Side;
  /** Beside the name. */
  tools?: React.ReactNode;
} & React.ComponentProps<"section">) {
  return (
    <section className={`side ${side}`} {...section}>
      <div className="label">
        <h2 className="flex items-center gap-2 font-semibold">
          {side === "after" && <span aria-hidden="true" className="size-2 rounded-full bg-accent" />}
          {NAME[side]}
        </h2>
        {tools}
      </div>
      <div className="view">{children}</div>
    </section>
  );
}
