import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSharedReport } from "@/lib/reports";
import { SharedReportView } from "./shared-report";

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
  return <SharedReportView token={token} {...shared} />;
}
