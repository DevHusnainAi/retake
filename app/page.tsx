import { getExample, listReports } from "@/lib/reports";
import { getUser } from "@/lib/supabase/server";
import { Account } from "./account";
import { Header } from "./header";
import { ReportList } from "./report-list";
import { Welcome } from "./welcome";

export default async function Home() {
  const user = await getUser();
  const reports = user ? await listReports() : [];
  const footer = (
    <footer className="mt-12">
      <Account user={user} hasReports={reports.length > 0} />
    </footer>
  );
  if (reports.length === 0) {
    return <Welcome example={await getExample()}>{user?.email && footer}</Welcome>;
  }
  return (
    <>
      <Header />
      <main className="col page">
        <ReportList reports={reports} />
        {footer}
      </main>
    </>
  );
}
