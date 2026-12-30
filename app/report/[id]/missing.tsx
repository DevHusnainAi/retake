import Link from "next/link";
import { Account } from "@/app/account";
import { Header, Message } from "@/app/header";
import type { User } from "@/lib/supabase/server";

/** Says the same for a deleted report and for somebody else's. */
export function ReportMissing({ user }: { user: User | null }) {
  return (
    <>
      <Header />
      <main className="col middle">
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
        <footer className="mx-auto">
          <Account user={user} />
        </footer>
      </main>
    </>
  );
}
