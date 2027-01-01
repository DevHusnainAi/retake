import "server-only";
import { redirect } from "next/navigation";
import { nextPath } from "@/lib/next-path";
import { listReports } from "@/lib/reports";
import { getUser } from "@/lib/supabase/server";

/** Where someone goes after signing in, and how many videos they could lose as a guest. Who is signed in goes there now. */
export async function whoEnters(asked: string | string[] | undefined) {
  const next = nextPath(asked);
  const user = await getUser();
  if (user?.email) redirect(next);
  return { next, atRisk: user ? (await listReports()).length : 0 };
}
