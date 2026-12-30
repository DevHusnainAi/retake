import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Header, Message } from "@/app/header";
import { getUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Account deleted · Retake" };

/** Where someone lands after deleting their account. */
export default async function DeletedPage() {
  if (await getUser()) redirect("/");
  return (
    <>
      <Header />
      <main className="col middle">
        <Message
          title="Your account is deleted"
          action={
            <Link href="/" className="btn btn-primary">
              Go to the home page
            </Link>
          }
        >
          Your bugs, your videos and your sign-in are gone.
        </Message>
      </main>
    </>
  );
}
