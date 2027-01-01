import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * A browser opens "/" without a session. Not a form that is sent there, and not the router of a page that is open:
 * it asks for no HTML, and would keep the home page for someone who has signed in since.
 */
const isNewHere = ({ method, nextUrl, cookies, headers }: NextRequest) =>
  nextUrl.pathname === "/" &&
  (method === "GET" || method === "HEAD") &&
  !!headers.get("accept")?.includes("text/html") &&
  !cookies.getAll().some(({ name }) => name.startsWith("sb-"));

/** Refreshes an old session before a page reads it, because pages cannot write cookies. */
export async function proxy(request: NextRequest) {
  // The home page is ready since the build, so nobody new waits for a check of who they are.
  // Their browser does not keep it: going back after signing in has to ask again.
  if (isNewHere(request))
    return NextResponse.rewrite(new URL("/home", request.url), { headers: { "cache-control": "private, no-store" } });
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(all, headers) {
          for (const { name, value } of all) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of all) response.cookies.set(name, value, options);
          for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
        },
      },
    },
  );
  await supabase.auth.getClaims();
  return response;
}

export const config = {
  // Not for files, and not for share links and agents, which have no session.
  matcher: ["/((?!_next/|r/|mcp$|.*\\.).*)"],
};
