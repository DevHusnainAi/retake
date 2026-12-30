import { forAi } from "@/lib/for-ai";
import { findShared } from "@/lib/reports";
import { getSharedStory } from "@/lib/story";

const HEADERS = {
  "content-type": "text/markdown; charset=utf-8",
  "cache-control": "no-store",
  "x-robots-tag": "noindex, nofollow",
  "x-content-type-options": "nosniff",
};

/** The text of "Copy for AI", at /r/<token>.md (see next.config.ts). A link that is off looks like an unknown one. */
export async function GET(request: Request, { params }: RouteContext<"/r/[token]/markdown">) {
  const { token } = await params;
  const [shared, story] = await Promise.all([findShared(token), getSharedStory(token)]);
  if (!shared || !story) return new Response(null, { status: 404, headers: HEADERS });
  const { title, status, bug } = shared;
  const text = forAi({ ...story, title, status, steps: bug.steps }, `${new URL(request.url).origin}/r/${token}`);
  return new Response(text, { headers: HEADERS });
}
