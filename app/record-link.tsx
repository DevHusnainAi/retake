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
    className={`btn btn-primary ${className}`}
  >
    Record a bug
  </Link>
);
