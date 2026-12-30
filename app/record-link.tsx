import Link from "next/link";

export const RecordLink = ({
  workspaceId,
  className = "btn-big",
}: {
  /** Where the bug goes. Without it, that is "Mine". */
  workspaceId?: string | null;
  className?: string;
}) => (
  <Link
    href={workspaceId ? `/record?workspace=${workspaceId}` : "/record"}
    className={`btn btn-primary group gap-2.25 ${className}`}
  >
    <span
      aria-hidden="true"
      className="size-2.25 rounded-full bg-[#e5484d] transition-transform duration-300 ease-(--ease) group-hover:scale-135"
    />
    Record a bug
  </Link>
);
