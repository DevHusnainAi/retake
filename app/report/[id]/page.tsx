import type { Metadata } from "next";
import Link from "next/link";
import { Account } from "@/app/account";
import { Header, Message } from "@/app/header";
import { getReport } from "@/lib/reports";
import { getUser } from "@/lib/supabase/server";
import { ReportView } from "./report-view";

export const metadata: Metadata = { title: "Report · Retake" };

export default async function ReportPage({ params }: PageProps<"/report/[id]">) {
  const { id } = await params;
  const user = await getUser();
  const found = user && (await getReport(id));

  if (!found) {
    return (
      <div className="mx-auto max-w-3xl px-5 pb-16">
        <Header />
        <main className="pt-2">
          <Message
            title="This report is not here"
            action={
              <Link href="/" className="btn btn-primary">
                See your reports
              </Link>
            }
          >
            It was deleted, or it belongs to another account. If someone sent you this page, ask them
            for the link from “Copy link”.
          </Message>
          <Account user={user} />
        </main>
      </div>
    );
  }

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
