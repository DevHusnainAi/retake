import type { Bug } from "@/lib/library-rules";
import { BugCard } from "./bug-card";

/** `grouped` keeps what needs you apart from the rest, when there is some of both. */
export function BugGrid({ bugs, grouped }: { bugs: Bug[]; grouped: boolean }) {
  const groups = [
    { title: "Needs you", bugs: bugs.filter((bug) => bug.needsYou) },
    { title: "Everything else", bugs: bugs.filter((bug) => !bug.needsYou) },
  ];
  if (!grouped || groups.some((group) => group.bugs.length === 0)) return <Cards bugs={bugs} />;
  return (
    <div className="grid gap-8">
      {groups.map((group) => (
        <section key={group.title}>
          <h2 className="mb-3 font-semibold text-muted">{group.title}</h2>
          <Cards bugs={group.bugs} />
        </section>
      ))}
    </div>
  );
}

function Cards({ bugs }: { bugs: Bug[] }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(20rem,100%),1fr))] gap-4">
      {bugs.map((bug) => (
        <li key={bug.id}>
          <BugCard bug={bug} />
        </li>
      ))}
    </ul>
  );
}
