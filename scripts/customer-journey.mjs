// Offline regression checks. Serve a temporary build directly in each browser
// context and intercept every request, including the VenPro catalogue and form.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { exportCatalogue } from "./venpro-catalogue.mjs";

const require = createRequire(import.meta.url);
const browsers = require(process.env.PLAYWRIGHT_CORE || "playwright-core");
const root = path.resolve(import.meta.dirname, "..");
const site = "https://example.invalid/nwautosupreme/";
const catalogue = exportCatalogue();
const services = catalogue.services.map(service => ({ ...service, id: service.code, version: "demo" }));
const files = await fs.mkdtemp(path.join(os.tmpdir(), "nwas-browser-"));

async function exercise(engine, width, height) {
  const browser = await browsers[engine].launch({ headless: true });
  try {
    const context = await browser.newContext({
      viewport: { width, height }, reducedMotion: "reduce", serviceWorkers: "block",
      hasTouch: width < 900, isMobile: engine !== "firefox" && width < 900,
    });
    const requests = [];
    const errors = [];
    await context.route("**/*", async route => {
      const req = route.request();
      // WebKit can load a local blob URL when decoding a photo via an image element.
      if (req.url().startsWith(`blob:${new URL(site).origin}/`)) return route.continue();
      if (req.url().startsWith(site) && req.method() === "GET") {
        const url = new URL(req.url());
        const relative = url.pathname.slice(new URL(site).pathname.length);
        const file = path.join(files, relative, relative.endsWith("/") || !relative ? "index.html" : "");
        try {
          await fs.access(file);
          return route.fulfill({ path: file });
        } catch {
          if (!relative.startsWith("missing/")) errors.push(relative);
          return route.fulfill({ path: path.join(files, "404.html"), status: 404 });
        }
      }
      if (req.url() === "https://venpro.app/api/website/v1") {
        const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type" };
        if (req.method() === "OPTIONS") return route.fulfill({ headers, status: 204 });
        const { action, payload } = req.postDataJSON();
        if (action === "catalogue") return route.fulfill({ headers, json: { services } });
        if (action === "ticket") return route.fulfill({ headers, json: { ticket: "a".repeat(64) } });
        if (action === "request") {
          requests.push(payload);
          // The shop could have received the first request even if its response never arrived.
          if (requests.length === 1) return route.abort();
          return route.fulfill({ headers, json: { reference: "WEB-000000000000" } });
        }
      }
      errors.push(req.url());
      return route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    page.on("pageerror", error => errors.push(error.message));
    const visit = async target => {
      await page.goto(site + target);
      await page.locator(".estimate-link").waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    };
    const button = name => page.getByRole("button", { name, exact: typeof name === "string" }).first();
    const fillDraft = async () => {
      await page.locator("#quote-vehicle").fill("2025 Example sedan");
      await page.locator(".quote-reply-row").getByRole("radio", { name: "Email" }).click();
      await page.locator("#quote-email").fill("demo@example.invalid");
      await page.locator(".quote-more summary").click();
      await page.locator('input[type="file"]').first().setInputFiles({
        name: "photo.png", mimeType: "image/png", buffer: await fs.readFile(path.join(root, "public/apple-touch-icon.png")),
      });
      await page.locator(".quote-attached").filter({ hasText: "1 photo attached" }).waitFor();
    };
    const checkEmptyDraft = async () => {
      for (const id of ["vehicle", "phone", "email"]) assert.equal(await page.locator("#quote-" + id).inputValue(), "");
      assert.equal(await page.locator(".quote-attached").innerText(), "Quote only · Phone reply");
    };
    const back = async url => {
      await page.goBack();
      await page.getByRole("dialog").first().waitFor({ state: "hidden" });
      assert.equal(page.url(), url);
    };

    await visit("missing/");
    assert.equal(await page.locator('link[rel="canonical"],meta[property="og:url"]').count(), 0);
    await page.locator("header a").first().click();
    await page.locator("#hero").waitFor();
    await page.waitForFunction(url => document.querySelector('link[rel="canonical"]')?.href === url, site);
    assert.equal(await page.locator('meta[name="robots"]').count(), 0);
    assert.equal(await page.locator(".service-card").count(), 6);
    await page.locator('a[href="#services-title"]').first().click();
    await button(/^Window tint/).click();
    await page.getByRole("dialog").first().waitFor();
    await back(site + "#services-title");
    await page.locator(".shop-proof-card").first().click();
    await page.locator("dialog[open]").waitFor();
    await back(site + "#services-title");

    await visit("price-book/?category=window-tint");
    const filtered = page.url();
    await button(/Full window tint, sedan: view details/).click();
    await page.getByRole("dialog").first().waitFor();
    await back(filtered);
    await button("Quote for Full window tint, sedan").click();
    await button("Send to Carlos").waitFor();
    const fields = page.locator(".quote-fields");
    assert.equal(await fields.locator('input:visible').count(), 2);
    if (height >= 560) {
      for (const id of ["vehicle", "phone"]) {
        const input = await page.locator("#quote-" + id).boundingBox();
        const fold = await fields.boundingBox();
        assert.ok(input.y >= fold.y && input.y + input.height <= fold.y + fold.height, id + " must be visible before scrolling");
      }
    }
    await button("Review").click();
    await button("Send to Carlos").click();
    await page.locator("#quote-vehicle:focus").waitFor();
    assert.equal(requests.length, 0);
    await fillDraft();
    await page.locator("#quote-phone").fill("425");
    await page.locator(".quote-more summary").click();
    await button("Send to Carlos").click();
    await page.locator(".quote-more[open] #quote-phone:focus").waitFor();
    assert.equal(requests.length, 0, "a hidden invalid contact should be shown for correction");
    await page.locator("#quote-phone").fill("");
    await page.locator(".quote-more summary").click();
    await page.locator(".quote-channel summary").click();
    const mode = name => page.locator(".quote-channel").getByRole("radio", { name, exact: true });
    await mode("Text").click();
    await button("Open text app").waitFor();
    await mode("Email").click();
    await button("Open email app").waitFor();
    await mode("Online").click();
    await button("Review").click();
    assert.match(await page.locator("#quote-message").innerText(), /demo@example.invalid/);
    await button("Edit").click();
    await button("Edit services").click();
    await page.getByRole("button", { name: /Remove Full window tint, sedan/ }).waitFor();
    await button("Done editing").click();
    await back(filtered);
    await button(/^My estimate/).click();
    assert.equal(await page.locator("#quote-email").inputValue(), "demo@example.invalid");
    assert.match(await page.locator(".quote-attached").innerText(), /Email reply.*1 photo attached/);
    await back(filtered);
    await page.locator("header a").first().click();
    await page.locator(".service-estimate").getByText("Clear all").click();
    await page.locator("footer").getByText("Window tint", { exact: true }).click();
    const add = page.locator(".mirror-heading button").first();
    await add.evaluate(node => node.scrollIntoView({ block: "center" }));
    await page.waitForFunction(() => [...document.querySelectorAll(".mirror-slide img")].filter(el => el.naturalWidth).length === 2);
    await page.locator(".mirror-vehicle-toggle").getByText("SUV").click();
    await page.locator(".mirror-split").click();
    await add.evaluate(node => node.scrollIntoView({ block: "center" }));
    const box = await add.boundingBox();
    const trim = await page.locator(".divider-seal").first().boundingBox();
    assert.ok(box.y + box.height < trim.y, "window tint action must be above the trim");
    await add.click();
    await checkEmptyDraft();
    await page.locator("#quote-vehicle").fill("2025 Example SUV");
    await page.locator("#quote-phone").fill("4255550147");
    await back(site + "services/window-tint/");
    await page.locator("footer").getByText("Leather seats", { exact: true }).click();
    await page.locator(".call-band-actions button").first().click();
    await page.locator(".quote-offer").waitFor();
    await button("Send to Carlos").click();
    await page.locator(".quote-offer:focus").waitFor();
    assert.equal(requests.length, 0, "an unanswered question cannot silently drop an upgrade");
    await button("Yes, ask Carlos").click();
    assert.match(await page.locator(".quote-selection").innerText(), /upholstery/i);
    await page.getByText("Request an appointment", { exact: true }).first().click();
    await button("Review").click();
    assert.match(await page.locator("#quote-message").innerText(), /upholstery/i);
    await button("Send to Carlos").click();
    await button("Try again").waitFor();
    assert.equal(requests.length, 1);
    assert.ok(requests[0].requestId);
    await button("Try again").click();
    await page.getByText("Request sent to Carlos", { exact: true }).first().waitFor();
    assert.equal(requests.length, 2);
    assert.deepEqual(requests[1], requests[0], "retry must keep the request ID and the customer's choices");
    assert.equal(requests[0].requestAppointment, true);
    assert.deepEqual(requests[0].services.map(service => service.id), ["item-11"]);
    assert.equal(requests[0].contact.email, "");
    assert.equal(requests[0].contact.preferred, "phone");
    assert.deepEqual(requests[0].photos, []);
    assert.match(requests[0].notes, /upholstery/i);
    await button("New request").click();
    await checkEmptyDraft();
    await fillDraft();
    await page.locator(".quote-channel summary").click();
    await mode("Email").click();
    await button("Open email app").waitFor();
    await page.getByRole("dialog").getByRole("button", { name: "Clear all" }).click();
    await button("Send to Carlos").waitFor();
    await checkEmptyDraft();
    await back(site + "services/leather-seats/");
    await visit("services/window-tint/");
    await button("Get a quote for home or business film").click();
    await page.locator("#quote-windowNotes").fill("Three office windows");
    assert.equal(await page.locator("#quote-vehicle").count(), 0);
    await page.locator("#quote-phone").fill("4255550147");
    await button("Send to Carlos").click();
    await button("Done").waitFor();
    assert.equal(requests[2].vehicle, "");
    assert.equal(requests[2].windowNotes, "Three office windows");
    assert.notEqual(requests[2].requestId, requests[0].requestId);
    assert.deepEqual(requests[2].photos, []);
    assert.deepEqual(errors, []);
    console.log(engine, width, "passed");
  } finally {
    await browser.close();
  }
}

try {
  execFileSync(process.execPath, ["node_modules/vite/bin/vite.js", "build", "--outDir", files, "--emptyOutDir"], {
    cwd: root, env: { ...process.env, SITE_URL: site, BASE_PATH: "/nwautosupreme/", VITE_VENPRO_SITE_KEY: "a".repeat(48) },
  });
  await exercise("chromium", 812, 375);
  await exercise("webkit", 320, 568);
  await exercise("firefox", 1280, 800);
} finally {
  await fs.rm(files, { recursive: true, force: true });
}
