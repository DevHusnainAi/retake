import Link from "next/link";
import { useDrafts } from "@/app/drafts";
import light from "@/app/light/light.module.css";
import css from "./record.module.css";

/** After a reload or a closed tab: the last recording of the same thing, to go on with. */
export function Waiting({ reportId }: { reportId?: string }) {
  const { drafts } = useDrafts();
  const draft = drafts?.find((draft) => draft.reportId === reportId);
  if (!draft) return null;
  return (
    <div className={css.waiting}>
      <p>Your last recording is still here.</p>
      <Link href={`/edit/${draft.id}`} className={light.quiet}>
        Continue
      </Link>
    </div>
  );
}
