import { listReports } from "@/lib/reports";
import { getUser } from "@/lib/supabase/server";
import { Account } from "./account";
import { Header } from "./header";
import { ReportList } from "./report-list";

export default async function Home() {
  const user = await getUser();
  const reports = user ? await listReports() : [];
  return (
    <div className="mx-auto max-w-3xl px-5 pb-16">
      <Header />
      <main className="pt-6 sm:pt-12">
        <ReportList reports={reports} />
        <Account user={user} hasReports={reports.length > 0} />
      </main>
    </div>
  );
}
