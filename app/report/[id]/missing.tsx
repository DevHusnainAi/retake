import Link from "next/link";
import { AccountButton } from "@/app/account-button";
import { Header, Message } from "@/app/header";
import { accountName } from "@/lib/account-name";
import type { User } from "@/lib/supabase/server";

/** Says the same for a deleted report and for somebody else's. */
export async function ReportMissing({ user }: { user: User | null }) {
  return (
    <>
      <Header>
        <AccountButton user={user} name={user?.email ? await accountName(user) : undefined} />
      </Header>
      <main className="col middle">
        <Message
          title="This video is not here"
          action={
            <div className="flex flex-wrap justify-center gap-3">
              {!user?.email && (
                <Link href="/sign-in" className="btn btn-secondary">
                  Sign in
                </Link>
              )}
              <Link href="/" className="btn btn-primary">
                {user ? "See your videos" : "Go to Retake"}
              </Link>
            </div>
          }
        >
          It was deleted, or it belongs to another account. If someone sent you this page, ask them
          for the link from “Copy link”.
        </Message>
      </main>
    </>
  );
}
