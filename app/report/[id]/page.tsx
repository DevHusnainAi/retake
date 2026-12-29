import type { Metadata } from "next";
import { Account } from "@/app/account";
import { getReport } from "@/lib/reports";
import { getUser } from "@/lib/supabase/server";
import { ReportMissing } from "./missing";
import { ReportView } from "./report-view";

export const metadata: Metadata = { title: "Report · Retake" };

export default async function ReportPage({ params }: PageProps<"/report/[id]">) {
  const { id } = await params;
  const user = await getUser();
  const found = user && (await getReport(id));

  if (!found) return <ReportMissing user={user} />;
  return (
    <ReportView key={id} {...found}>
      <Account user={user} hasReports />
    </ReportView>
  );
}
