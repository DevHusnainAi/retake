import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { cache } from "react";

/** Acts as the signed-in user, so row level security decides what it can read. */
export const userClient = cache(async () => {
  const store = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll(all) {
          try {
            for (const { name, value, options } of all) store.set(name, value, options);
          } catch {
            // Server Components cannot write cookies. proxy.ts already refreshed them.
          }
        },
      },
    },
  );
});

/** Skips row level security. Check who is asking before using it. */
export const admin = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

export type User = { id: string; /** Missing for an anonymous user. */ email?: string };

/** The name in their token. It can be an old one, so this is only for a page that is still on its way. */
export async function guessName(): Promise<string | undefined> {
  const { data } = await (await userClient()).auth.getClaims();
  const name: unknown = data?.claims.user_metadata?.name;
  return typeof name === "string" ? name : undefined;
}

/** Who is signed in. The token's signature is checked, so this can be trusted. */
export const getUser = cache(async (): Promise<User | null> => {
  const { data } = await (await userClient()).auth.getClaims();
  if (!data) return null;
  const { sub, email, is_anonymous } = data.claims;
  return { id: sub, email: is_anonymous ? undefined : email };
});
