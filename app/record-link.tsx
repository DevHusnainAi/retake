import Link from "next/link";

/** Without a workspace the bug goes to "Mine". */
export const RecordLink = ({ workspaceId }: { workspaceId: string | null }) => (
  <Link
    href={workspaceId ? `/record?workspace=${workspaceId}` : "/record"}
    className="btn btn-primary btn-big group gap-2.25"
  >
    <span
      aria-hidden="true"
      className="size-2.25 rounded-full bg-[#e5484d] transition-transform duration-300 ease-(--ease) group-hover:scale-135"
    />
    Record a bug
  </Link>
);
