// Adding an email keeps the reports, and they are there after signing in somewhere else.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { addReport, BASE, button, cleanUp, launch, makeAnonymous, signIn, userIn } from "./cloud.mjs";

const { browser, open } = await launch();
try {
  const ann = await makeAnonymous();
  const report = await addReport(ann, "Ann's bug");
  await addReport(ann, "Ann's second bug");
  const email = `retake-${randomUUID()}@example.com`;
  const password = randomUUID();
  const fill = async (page, { mail = email, word = password } = {}) => {
    await page.getByLabel("Email").fill(mail);
    await page.getByRole("textbox", { name: "Password" }).fill(word);
  };

  const first = await open();
  await signIn(first, ann);
  const page = await first.newPage();
  await page.goto(`${BASE}/report/${report.id}`);
  await button(page, "Account").click();
    assert.equal(await button(page, "Sign out").count(), 0, "a guest can sign out and lose their bugs");
  await page.getByRole("link", { name: "Keep your videos" }).click();
  await page.waitForURL("**/sign-in?next=/report/**");
  await fill(page);
  await button(page, "Create account").click();
  await page.waitForURL(`${BASE}/report/${report.id}`);
  await button(page, "Account").click();
  await page.getByText(email.split("@")[0], { exact: true }).waitFor();
  assert.equal((await userIn(first)).id, ann.id, "the email went to another user");

  await first.setOffline(true);
  await button(page, "Sign out").click();
  await page.getByText("Check your connection and try again.").waitFor();
  await first.setOffline(false);
  await button(page, "Sign out").click();
  await page.waitForURL(`${BASE}/`);
  assert.equal(await userIn(first), null);
  await page.goto(`${BASE}/report/${report.id}`);
  await page.getByText("This video is not here").waitFor();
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
  await other.goto(BASE);
  await other.getByRole("link", { name: "Ann's second bug" }).first().waitFor();
  assert.equal(await other.getByRole("main").locator("article h2, li h3").count(), 2, "not all bugs came along");
  await other.getByRole("button", { name: /, Account$/ }).click();
  await other.locator("#account").getByText(email.split("@")[0], { exact: true }).waitFor();
  await other.getByRole("link", { name: "Settings" }).click();
  await other.waitForURL("**/settings");
  console.log("OK signed in from a fresh browser context");

  // An anonymous user with a report is warned before switching accounts, and cannot take this email.
  const bob = await makeAnonymous();
  const bobs = await addReport(bob, "Bob's bug");
  const third = await open();
  await signIn(third, bob);
  const bobPage = await third.newPage();
  await bobPage.goto(`${BASE}/sign-in`);
  await bobPage.getByText("keep the video you made here").waitFor();
  await button(bobPage, "Sign in").click();
  await bobPage.getByText("The video you made in this browser is not kept under an email.").waitFor();
  await bobPage.goto(`${BASE}/report/${bobs.id}`);
  await button(bobPage, "Account").click();
  await bobPage.getByRole("link", { name: "Keep your videos" }).click();
  await fill(bobPage);
  await button(bobPage, "Create account").click();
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

  // A guest who signs in anyway hears how many bugs that costs, and gets the other account.
  const cat = await makeAnonymous();
  await addReport(cat, "Cat's bug");
  await addReport(cat, "Cat's second bug");
  const fourth = await open();
  await signIn(fourth, cat);
  const catPage = await fourth.newPage();
  await catPage.goto(`${BASE}/sign-in`);
  await catPage.getByText("keep the 2 videos you made here").waitFor();
  await button(catPage, "Sign in").click();
  await catPage.getByText("The 2 videos you made in this browser are not kept under an email.").waitFor();
  await fill(catPage);
  await button(catPage, "Sign in anyway").click();
  await catPage.waitForURL(`${BASE}/`);
  assert.equal((await userIn(fourth)).id, ann.id);
  await catPage.getByText("Ann's second bug").first().waitFor();
  assert.equal(await catPage.getByText("Cat's bug").count(), 0);
  console.log("OK a guest who signs in anyway was told the number of bugs");
} finally {
  await browser.close();
  await cleanUp();
}
