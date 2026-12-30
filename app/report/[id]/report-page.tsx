import { Header } from "@/app/header";
import { StatusPill } from "@/app/marks";
import type { Status } from "@/lib/report-rules";

/** The page around a report, for its owner and for whoever has the link. */
export function ReportPage({
  title,
  status,
  filling,
  tools,
  children,
}: {
  title: string;
  status: Status;
  /** "Fixed" was just pressed. */
  filling?: boolean;
  /** At the right end of the top bar. */
  tools?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <>
      <Header
        beside={
          <div className="flex min-w-0 gap-x-3 gap-y-0.5 max-md:flex-col md:items-center">
            <h1
              title={title}
              className="min-w-0 truncate leading-tight font-semibold max-md:text-sm"
            >
              {title}
            </h1>
            <StatusPill status={status} fills={filling} />
          </div>
        }
      >
        {tools}
      </Header>
      <div className="room">
        <main className="col pb-8">{children}</main>
      </div>
    </>
  );
}
