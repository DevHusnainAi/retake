import { createBrowserClient } from "@supabase/ssr";

/** Only for signing in and out. Reports are read and changed on the server. */
export const browserClient = () =>
  createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
