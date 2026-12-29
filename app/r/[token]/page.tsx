import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Header } from "@/app/header";
import { BugVideo } from "@/app/report/[id]/bug-video";
import { SideBySide } from "@/app/report/[id]/side-by-side";
import { getSharedReport } from "@/lib/reports";
import { FixPanel } from "./fix-panel";

export const metadata: Metadata = {
  title: "A bug to fix · Retake",
  description: "Watch the bug, jump to each step, and say when it is fixed.",
  robots: { index: false },
};

/** What the developer sees. No account, only the link. */
export default async function SharePage({ params }: PageProps<"/r/[token]">) {
  const { token } = await params;
  const shared = await getSharedReport(token);
  if (!shared) notFound();
  const { title, status, fixClaimedAt, bug, retake } = shared;
  const panel = (
    <FixPanel token={token} status={status} fixClaimedAt={fixClaimedAt} hasRetake={!!retake} />
  );

  return (
    <div className="mx-auto max-w-7xl px-5 pb-16">
      <Header />
      <main>
        <h1 className="mb-5 text-2xl font-semibold tracking-tight break-words sm:text-3xl">{title}</h1>
        {retake ? (
          <>
            <div className="mb-6">{panel}</div>
            <SideBySide before={bug} after={retake}>
              {null}
            </SideBySide>
          </>
        ) : (
          <BugVideo recording={bug} action={panel} />
        )}
      </main>
    </div>
  );
}
