// Exercise real browser encoders, network failures and the confirmation UI with
// a disposable VenPro demo only. Never transmit a quote to a public endpoint.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const pw = require(process.env.PLAYWRIGHT_CORE || "playwright-core");
const base = new URL(process.env.SHOP_URL || "http://127.0.0.1:19330/");
const api = new URL(process.env.DEMO_ENDPOINT || "http://127.0.0.1:19322/demo-venpro-website/us-central1/vendorStorefrontV1");
for (const url of [base, api]) {
  assert.equal(url.hostname, "127.0.0.1");
  assert.equal(url.protocol, "http:");
}
assert.match(api.pathname, /^\/demo-venpro-[a-z0-9-]+\/us-central1\/vendorStorefrontV1$/);
const output = process.env.ESTIMATE_CAPTURES;
if (output) await fs.mkdir(output, { recursive: true });
const photo = fileURLToPath(new URL("../public/apple-touch-icon.png", import.meta.url));
const cases = [
  ["chrome", "chromium", 1366], ["msedge", "chromium", 390],
  ["firefox", "firefox", 1280], ["webkit", "webkit", 390],
  ["chromium", "chromium", 360],
];

async function exercise([name, engine, width]) {
  const channel = engine !== name ? name : undefined;
  const browser = await pw[engine].launch({ channel, headless: true });
  const ctx = await browser.newContext({
    viewport: { width, height: width < 600 ? 844 : 900 }, hasTouch: width < 600,
    reducedMotion: "reduce", serviceWorkers: "block",
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  const requests = [], errors = [];
  let catalogues = 0;
  const dropConfirmation = name === "chrome";
  const failStartup = name === "msedge";
  const shot = state => output && page.screenshot({ path: path.join(output, name + "-" + state + ".png") });
  try {
    page.on("pageerror", error => errors.push(error.name));
    await ctx.route("**/*", async route => {
      const req = route.request();
      const url = new URL(req.url());
      if (req.resourceType() === "document" && req.frame() !== page.mainFrame()) return route.abort();
      if (url.origin === base.origin && req.method() === "GET") return route.continue();
      if (url.href !== api.href || req.method() !== "POST") return route.abort();
      const message = req.postDataJSON();
      if (message.action === "catalogue") {
        catalogues++;
        if (failStartup && catalogues <= 2) return route.abort();
        if (name === "firefox") await new Promise(resolve => setTimeout(resolve, 7100));
      }
      if (message.action === "request") {
        requests.push(message);
        if (dropConfirmation && requests.length === 1) {
          const response = await route.fetch({ maxRedirects: 0 });
          assert.equal(response.status(), 200);
          return route.abort();
        }
      }
      return route.continue();
    });
    await page.goto(new URL("services/window-tint/", base).href, { waitUntil: "domcontentloaded" });
    const button = label => page.getByRole("button", { name: label, exact: true }).first();
    await button("Quote for Full window tint, sedan").click();
    const channel = page.locator(".quote-channel");
    if (!await channel.evaluate(node => node.open)) await channel.locator("summary").click();
    const group = page.getByRole("radiogroup", { name: "Contact method" });
    const mode = label => group.getByRole("radio", { name: label });
    assert.ok(await mode("Online").isChecked());
    await page.locator("#quote-vehicle").fill("2023 Example Sedan");
    await page.locator("#quote-phone").fill("4255550147");
    await page.locator(".quote-more summary").click();
    await page.locator("textarea[name=notes]").fill("Fictitious browser check " + name);
    if (failStartup) {
      await button("Refresh prices").click();
      if (catalogues < 3) await button("Refresh prices").click();
    }
    if (name === "firefox") {
      await mode("Text").click();
      await button("Open text app").waitFor();
      await page.getByText(/Checking current prices/).waitFor({ state: "hidden" });
      await page.waitForResponse(r => r.url() === api.href && r.status() === 200);
      assert.ok(await mode("Text").isChecked());
      await mode("Email").click();
      await button("Open email app").waitFor();
      await mode("Online").click();
    }
    await button("Send to Carlos").waitFor();
    assert.equal(await page.locator("#quote-vehicle").inputValue(), "2023 Example Sedan");
    assert.equal(await page.locator("iframe").count(), 0);
    await page.locator("input[type=file]").first().setInputFiles(photo);
    await page.getByText("apple-touch-icon.jpg", { exact: true }).first().waitFor();
    await page.getByText("Request an appointment", { exact: true }).first().click();
    await shot("ready");
    await button("Send to Carlos").click();
    if (dropConfirmation) {
      await button("Try again").waitFor();
      assert.equal(await page.getByText("Request sent to Carlos").count(), 0);
      await button("Try again").click();
    }
    const result = page.getByText(/WEB-[A-F0-9]{12}/).first();
    await result.waitFor();
    const reference = (await result.innerText()).match(/WEB-[A-F0-9]{12}/)[0];
    assert.equal(requests.length, dropConfirmation ? 2 : 1);
    if (dropConfirmation) {
      assert.deepEqual(requests[0].payload, requests[1].payload);
      assert.notEqual(requests[0].ticket, requests[1].ticket);
    }
    assert.equal(requests[0].payload.photos.length, 1);
    assert.equal(requests[0].payload.requestAppointment, true);
    assert.equal(requests[0].payload.services.length, 1);
    assert.equal(await page.getByText("Appointment pending confirmation", { exact: true }).count(), 1);
    assert.doesNotMatch(JSON.stringify(await ctx.storageState()), /Example Sedan|Fictitious browser check|4255550147/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    assert.deepEqual(errors, []);
    await shot("saved");
    console.log([name, browser.version(), width, reference, catalogues, requests.length].join(" "));
  } catch (error) {
    await shot("error");
    console.error(name, "failed after", catalogues, "catalogue loads and", requests.length, "submissions");
    throw error;
  } finally {
    await browser.close();
  }
}

for (const row of cases) {
  if (process.argv.length > 2 && !process.argv.slice(2).includes(row[0])) continue;
  try { await exercise(row); }
  catch (error) { console.error(error.message.slice(0, 550)); process.exitCode = 1; }
}
