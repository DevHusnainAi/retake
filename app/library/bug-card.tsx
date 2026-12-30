import Link from "next/link";
import { useState } from "react";
import { LocalTime } from "@/app/local-time";
import { StatusPill } from "@/app/marks";
import type { Bug } from "@/lib/library-rules";
import { setOpened } from "@/lib/opened";

const NEED = { retake: "Record a retake to check the fix", result: "Say if it is fixed" };

/** As high as the highest card in its row. */
export function BugCard({ bug }: { bug: Bug }) {
  return (
    <Link
      href={`/report/${bug.id}`}
      onNavigate={() => setOpened(bug)}
      className="tap block h-full overflow-hidden rounded-xl border border-line"
    >
      <span className="grid grid-cols-2 gap-px">
        <Still address={bug.before} />
        {bug.after ? (
          <Still address={bug.after.still} />
        ) : (
          <span className="grid aspect-video place-items-center text-sm text-muted">No retake yet</span>
        )}
      </span>
      <span className="grid grid-cols-2 gap-px border-t border-line text-sm leading-8 text-muted">
        <span className="px-4">Before</span>
        {bug.after && (
          <span className="flex items-center gap-2 px-4">
            <span className="size-2 rounded-full bg-accent" />
            After
          </span>
        )}
      </span>
      <span className="block px-4 pt-1 pb-4">
        <span className="line-clamp-2 leading-6 font-semibold wrap-anywhere">{bug.title}</span>
        {bug.need && <span className="block text-sm leading-6 text-muted">{NEED[bug.need]}</span>}
        <span className="mt-3 flex items-center gap-3">
          <StatusPill status={bug.status} />
          <span className="ml-auto flex min-w-0 gap-1.5 text-sm text-muted">
            {bug.madeBy && (
              <>
                <span className="truncate">{bug.madeBy}</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="shrink-0">
              <LocalTime ms={bug.createdAt} dateOnly />
            </span>
          </span>
        </span>
      </span>
    </Link>
  );
}

/** A picture of one recording. Without one it is a plain frame. */
function Still({ address }: { address: string | null }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className="block aspect-video bg-soft">
      {address && !broken && (
        // eslint-disable-next-line @next/next/no-img-element -- already small, and its address changes every time
        <img
          src={address}
          alt=""
          loading="lazy"
          className="size-full object-contain"
          onError={() => setBroken(true)}
        />
      )}
    </span>
  );
}
