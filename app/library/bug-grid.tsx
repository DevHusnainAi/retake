import type { Bug } from "@/lib/library-rules";
import { BugCard } from "./bug-card";

/** `grouped` keeps what needs you apart from the rest, when there is some of both. */
export function BugGrid({ bugs, grouped }: { bugs: Bug[]; grouped: boolean }) {
  const groups = [
    { title: "Needs you", bugs: bugs.filter((bug) => bug.need) },
    { title: "Everything else", bugs: bugs.filter((bug) => !bug.need) },
  ];
  if (!grouped || groups.some((group) => group.bugs.length === 0)) return <Cards bugs={bugs} />;
  return (
    <div className="grid gap-8">
      {groups.map((group) => (
        <section key={group.title}>
          <h2 className="mb-3 text-sm font-semibold text-muted">{group.title}</h2>
          <Cards bugs={group.bugs} />
        </section>
      ))}
    </div>
  );
}

const Cards = ({ bugs }: { bugs: Bug[] }) => (
  <Grid>
    {bugs.map((bug) => (
      <li key={bug.id}>
        <BugCard bug={bug} />
      </li>
    ))}
  </Grid>
);

const Grid = ({ children }: { children: React.ReactNode }) => (
  <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(20rem,100%),1fr))] gap-4">{children}</ul>
);

/** Before the bugs are there: the shape of six cards with short titles. */
export const GhostGrid = () => (
  <Grid>
    {Array.from({ length: 6 }, (_, i) => (
      <li key={i} className="overflow-hidden rounded-2xl border border-line bg-soft">
        <div className="aspect-[32/9] bg-raised" />
        <div className="box-content h-8 border-t border-line" />
        <div className="px-4 pt-1 pb-4">
          <div className="h-6 py-1">
            <div className="h-full w-3/5 rounded bg-raised" />
          </div>
          <div className="mt-3 h-6 w-16 rounded-full bg-raised" />
        </div>
      </li>
    ))}
  </Grid>
);
