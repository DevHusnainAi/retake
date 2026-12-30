import { readRequestBody, WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/server";
import { agentOf } from "@/lib/agent-keys";
import { makeServer } from "./tools";

// The door for coding agents: MCP over streamable HTTP, without sessions. The SDK checks neither who asks nor from
// where, so that happens here, before it reads anything.

const MAX_BYTES = 64 * 1024;
const NO_STORE = { "cache-control": "no-store" };

const refuse = (status: number, error: string, headers = {}) =>
  Response.json({ error }, { status, headers: { ...NO_STORE, ...headers } });

const onlyPost = () => refuse(405, "Only POST works here.", { allow: "POST" });
export { onlyPost as DELETE, onlyPost as GET, onlyPost as OPTIONS, onlyPost as PATCH, onlyPost as PUT };

export async function POST(request: Request): Promise<Response> {
  try {
    return await answer(request);
  } catch (error) {
    console.error(error);
    return refuse(500, "Something went wrong on our side. Try again.");
  }
}

async function answer(request: Request) {
  const site = new URL(request.url).origin;
  // A browser always sends it, so another website cannot use someone's browser to get in.
  const origin = request.headers.get("origin");
  if (origin !== null && origin !== site) return refuse(403, "Not from this website.");

  const agent = await agentOf(request.headers.get("authorization"));
  if (!agent) return refuse(401, "This needs a key that works.", { "www-authenticate": "Bearer" });
  if (agent === "too many") return refuse(429, "Too many calls. Wait a minute.", { "retry-after": "60" });

  // Counts what arrives, whatever Content-Length says.
  const body = await readRequestBody(request, MAX_BYTES);
  if (body.tooLarge) return refuse(413, "This is too large.");
  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(body.text);
  } catch {
    return refuse(400, "This is not JSON.");
  }
  // One request is one call. Many in a list would get past the limit.
  if (Array.isArray(parsedBody)) return refuse(400, "Send one message at a time.");

  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await makeServer(agent, site).connect(transport);
  const response = await transport.handleRequest(request, { parsedBody });
  response.headers.set("cache-control", NO_STORE["cache-control"]);
  return response;
}
