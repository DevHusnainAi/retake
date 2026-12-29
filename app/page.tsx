import { listReports } from "@/lib/reports";
import { getUser } from "@/lib/supabase/server";
import { Account } from "./account";
import { Header } from "./header";
import { ReportList } from "./report-list";

export default async function Home() {
  const user = await getUser();
  const reports = user ? await listReports() : [];
  return (
    <>
      <Header />
      <main className="page">
        <ReportList reports={reports} />
        <footer className="mt-12">
          <Account user={user} hasReports={reports.length > 0} />
        </footer>
      </main>
    </>
  );
}
