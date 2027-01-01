// Deleting an account when Supabase fails in the middle: the person can still sign in and finish it.
// Needs an app of its own that talks to Supabase through this file:
//   export NEXT_PUBLIC_SUPABASE_URL=http://localhost:3199 BASE_URL=http://localhost:3103
//   npx next dev -p 3103, and: SUPABASE=<the real address> node --env-file=.env.local e2e/delete-halfway.mjs
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { addReport, admin, BASE, button, cleanUp, filesOf, launch, makeUser, signIn, stranger } from "./cloud.mjs";

/** The kind of request that fails now, as "METHOD /start/of/path". */
let broken = null;
const proxy = createServer(async (request, response) => {
  if (broken && `${request.method} ${request.url}`.startsWith(broken)) return response.writeHead(500).end("{}");
  const chunks = await Array.fromAsync(request);
  const headers = { ...request.headers };
  for (const name of ["host", "connection", "content-length", "transfer-encoding", "expect"]) delete headers[name];
  const answer = await fetch(process.env.SUPABASE + request.url, {
    method: request.method, headers, body: chunks.length ? Buffer.concat(chunks) : undefined,
  });
  const back = Object.fromEntries(answer.headers);
  for (const name of ["content-encoding", "content-length", "transfer-encoding", "connection"]) delete back[name];
  response.writeHead(answer.status, back).end(Buffer.from(await answer.arrayBuffer()));
}).listen(3199);

const { browser, open } = await launch();
try {
  const ann = await makeUser();
  await addReport(ann, "Ann's bug");
  const context = await open();
  await signIn(context, ann);
  const page = await context.newPage();
  await page.goto(`${BASE}/settings`);
  const row = page.locator('details[aria-label="Delete account"]');
  await row.locator("summary").click();
  await button(row, "Delete account").click();
  const dialog = page.getByRole("dialog", { name: "Delete your account?" });
  const press = async () => {
    await dialog.getByLabel("Your password").fill(ann.password);
    await button(dialog, "Delete account").click();
  };
  const canSignIn = async () => !(await stranger().auth.signInWithPassword(ann)).error;

  broken = "POST /rest/v1/rpc/delete_account_data";
  await press();
  await page.getByText("Check your connection and try again.").waitFor();
  broken = null;
  assert.equal((await admin.from("reports").select("id").eq("owner", ann.id)).data.length, 1);
  assert.equal((await filesOf(ann.id)).length, 1);
  console.log("OK the rows fail: nothing is gone");

  for (const [what, request, files] of [
    ["the files", "DELETE /storage/v1/object/videos", 1],
    ["the sign-in", "DELETE /auth/v1/admin/users", 0],
  ]) {
    broken = request;
    await press();
    await page.getByText("Try again to finish.").waitFor();
    broken = null;
    assert.equal((await filesOf(ann.id)).length, files);
    assert.ok(await canSignIn(), "locked out");
    await page.getByText("your 1 video").waitFor({ state: "detached" });
    console.log(`OK ${what} fail: Ann can still sign in`);
  }

  await press();
  await page.waitForURL(`${BASE}/settings/deleted`);
  assert.deepEqual(await filesOf(ann.id), []);
  assert.ok(!(await canSignIn()));
  console.log("OK trying again finishes it");
} finally {
  broken = null;
  await browser.close();
  await cleanUp();
  proxy.close();
  proxy.closeAllConnections();
}
