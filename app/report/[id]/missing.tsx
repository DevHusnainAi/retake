import Link from "next/link";
import { AccountButton } from "@/app/account-button";
import { LightPage } from "@/app/light/frame";
import light from "@/app/light/light.module.css";
import { accountName } from "@/lib/account-name";
import type { User } from "@/lib/supabase/server";

/** Says the same for a deleted report and for somebody else's. */
export async function ReportMissing({ user }: { user: User | null }) {
  return (
    <LightPage
      time="noon"
      actions={<AccountButton user={user} name={user?.email ? await accountName(user) : undefined} />}
    >
      <main className={light.message}>
        <h1>This video is not here</h1>
        <p>
          It was deleted, or it belongs to another account. If someone sent you this page, ask them for the link from
          “Copy link”.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {!user?.email && (
            <Link href="/sign-in" className={`${light.quiet} text-ink`}>
              Sign in
            </Link>
          )}
          <Link href="/" className={light.solid}>
            {user ? "See your videos" : "Go to Retake"}
          </Link>
        </div>
      </main>
    </LightPage>
  );
}
