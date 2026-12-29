import type { Metadata } from "next";
import { Account } from "@/app/account";
import { Header } from "@/app/header";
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
    <div className="mx-auto max-w-7xl px-5 pb-16">
      <Header />
      <main>
        <ReportView key={id} {...found} />
        <Account user={user} hasReports />
      </main>
    </div>
  );
}
