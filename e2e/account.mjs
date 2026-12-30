// Adding an email keeps the reports, and they are there after signing in somewhere else.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { addReport, BASE, button, cleanUp, launch, makeAnonymous, SHOTS, signIn, userIn } from "./cloud.mjs";

const { browser, open } = await launch();
try {
  const ann = await makeAnonymous();
  const report = await addReport(ann, "Ann's bug");
  const email = `retake-${randomUUID()}@example.com`;
  const password = randomUUID();
  const fill = async (page, { mail = email, word = password } = {}) => {
    await page.getByLabel("Email").fill(mail);
    await page.getByLabel("Password").fill(word);
  };

  const first = await open();
  await signIn(first, ann);
  const page = await first.newPage();
  await page.goto(`${BASE}/report/${report.id}`);
  await button(page, "Sign out").click();
  await page.getByText("You would lose your reports").waitFor();
  await page.screenshot({ path: `${SHOTS}/sign-out-warning.png`, fullPage: true });
  await button(page, "Keep them with an email").click();
  await fill(page);
  await button(page, "Keep my reports").click();
  await page.getByText(`Signed in as ${email}`).waitFor();
  assert.equal((await userIn(first)).id, ann.id, "the email went to another user");

  // No warning now, because nothing is lost.
  await button(page, "Sign out").click();
  await page.waitForURL(`${BASE}/`);
  assert.equal(await userIn(first), null);
  await page.goto(`${BASE}/report/${report.id}`);
  await page.getByText("This report is not here").waitFor();
  console.log("OK email added, signed out");

  const second = await open();
  const other = await second.newPage();
  await other.goto(`${BASE}/sign-in`);
  await fill(other, { word: "not the password" });
  await button(other, "Sign in").click();
  await other.getByText("That email and password do not match.").waitFor();
  await fill(other);
  await button(other, "Sign in").click();
  await other.waitForURL(`${BASE}/`);
  await other.goto(`${BASE}/report/${report.id}`);
  await other.getByRole("heading", { name: "Ann's bug" }).waitFor();
  console.log("OK signed in from a fresh browser context");

  // An anonymous user with a report is warned before switching accounts, and cannot take this email.
  const bob = await makeAnonymous();
  const bobs = await addReport(bob, "Bob's bug");
  const third = await open();
  await signIn(third, bob);
  const bobPage = await third.newPage();
  await bobPage.goto(`${BASE}/sign-in`);
  await bobPage.getByText("Keep the report you made here").waitFor();
  await button(bobPage, "Sign in").click();
  await bobPage.getByText("not kept under an email").waitFor();
  await bobPage.goto(`${BASE}/report/${bobs.id}`);
  await button(bobPage, "Keep your reports on any device").click();
  await fill(bobPage);
  await button(bobPage, "Keep my reports").click();
  await bobPage.getByText("That email already has an account.").waitFor();
  console.log("OK warned about switching, taken email refused");

  // Creating an account on the sign-in page keeps them too, and never sends anyone to another site.
  await bobPage.goto(`${BASE}/sign-in?next=//example.com`);
  await fill(bobPage, { mail: `retake-${randomUUID()}@example.com` });
  await button(bobPage, "Create account").click();
  await bobPage.waitForURL(`${BASE}/`);
  assert.equal((await userIn(third)).id, bob.id, "the account went to another user");
  await bobPage.goto(`${BASE}/sign-in?next=/report/${bobs.id}`);
  await bobPage.waitForURL(`${BASE}/report/${bobs.id}`);
  await bobPage.getByRole("heading", { name: "Bob's bug" }).waitFor();
  console.log("OK an account from the sign-in page keeps the reports");
} finally {
  await browser.close();
  await cleanUp();
}
