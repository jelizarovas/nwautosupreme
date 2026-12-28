import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ROUTES } from "../src/lib/routes.js";
import { faqFor } from "../src/data/faq.js";

const root = path.resolve(import.meta.dirname, "..");
const read = file => fs.readFile(file, "utf8");

test("Vite build: route pages, 404, JSON-LD, SEO files and @jel/ui in the bundle", { timeout: 180_000 }, async () => {
  const out = await fs.mkdtemp(path.join(os.tmpdir(), "nwas-build-"));
  try {
    execFileSync(process.execPath, [path.join(root, "node_modules/vite/bin/vite.js"), "build", "--outDir", out, "--emptyOutDir", "--logLevel", "error"], { cwd: root, stdio: "pipe" });
    const index = await read(path.join(out, "index.html"));
    const missing = await read(path.join(out, "404.html"));
    assert.match(missing, /<h1>Page not found<\/h1>/);
    assert.match(missing, /name="robots" content="noindex"/);
    assert.doesNotMatch(missing, /hero-after|FAQPage|AutoRepair|rel="canonical"|og:url/);

    const ld = JSON.parse(index.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const [business, faq] = ld["@graph"];
    assert.equal(business["@type"], "AutoRepair");
    assert.equal(business.hasOfferCatalog.itemListElement.flatMap(c => c.itemListElement).length, 23);
    assert.match(business.priceRange, /^From \$/);
    assert.equal(faq["@type"], "FAQPage");
    assert.match(index, /<h1 id="hero-title"[^>]*>The options <br>you wish came <br><span>standard\.<\/span><\/h1>/);
    assert.match(index, /<img src="[^"]*logo-reverse-white-[^"]+\.svg"/);
    const heroPreloads = index.match(/<link rel="preload" as="image"[^>]*>/g);
    assert.equal(heroPreloads?.length, 2);
    for (const preload of heroPreloads) {
      const url = preload.match(/href="([^"]+)"/)[1];
      assert.ok(index.includes(`src="${url}"`) || index.includes(`srcset="${url}"`), url);
    }
    assert.match(heroPreloads[0], /hero-after-mobile[^>]*\.webp" media="\(max-width: 600px\)" fetchpriority="high"/);
    assert.match(heroPreloads[1], /hero-after-[^>]*\.webp" media="\(min-width: 601px\)" fetchpriority="high"/);

    for (const route of ROUTES.filter(r => r.path !== "/")) {
      const html = await read(path.join(out, route.path, "index.html"));
      assert.doesNotMatch(html, /hero-after|fetchpriority="high"/);
      const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])["@graph"];
      const questions = graph.find(entry => entry["@type"] === "FAQPage")?.mainEntity || [];
      assert.deepEqual(questions.map(question => question.name), faqFor(route.id).map(entry => entry.q), route.path);
      assert.ok(html.includes(`<title>${route.title.replace(/&/g, "&amp;")}</title>`), route.path);
      assert.ok(html.includes(`content="${route.description.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"`), route.path);
    }
    for (const file of ["robots.txt", "sitemap.xml", "llms.txt", "llms-full.txt", "favicon.ico", "og-image.jpg"]) await fs.access(path.join(out, file));

    const assets = await fs.readdir(path.join(out, "assets"));
    for (const photo of ["hero-after", "hero-before", "hero-after-mobile", "hero-before-mobile", "ppf-overhead", "tint-before", "tint-after", "tint-window-mask", "leather-before", "leather-after", "wheel-before", "wheel-after", "logo-page-2", "logo-reverse-white"]) {
      assert.ok(assets.some(name => name.startsWith(photo + "-")), photo);
    }
    const js = (await Promise.all(assets.filter(n => n.endsWith(".js")).map(n => read(path.join(out, "assets", n))))).join("\n");
    const css = (await Promise.all(assets.filter(n => n.endsWith(".css")).map(n => read(path.join(out, "assets", n))))).join("\n");
    assert.match(js, /data-btn-kind/, "@jel/ui Button is bundled");
    assert.match(js, /Alea custom leather/);
    assert.doesNotMatch(js, /customElements\.define/, "no legacy web components");
    assert.match(css, /--primary:\s*226 64% 35%/, "brand palette");
    assert.match(css, /\.tint-film/);
    assert.equal(assets.some(n => n.endsWith(".map")), false);
  } finally {
    await fs.rm(out, { recursive: true, force: true });
  }
});

test("components use @jel/ui controls and the automotive icon set", async () => {
  const dir = path.join(root, "src/components");
  const components = (await fs.readdir(dir, { recursive: true })).filter(name => name.endsWith(".jsx"));
  const text = (await Promise.all(components.map(name => read(path.join(dir, name))))).join("\n");
  for (const name of ["Button", "ButtonGroup", "Badge", "OdometerDigits", "OverlayDialog", "OverlaySheet", "Input", "Select"]) assert.match(text, new RegExp(`\\b${name}\\b`), name);
  assert.match(text, /from "@jel\/ui"/);
  const pages = (await Promise.all((await fs.readdir(path.join(root, "src/pages"))).map(f => read(path.join(root, "src/pages", f))))).join("\n");
  assert.match(pages, /<Tabs\b/);
  for (const icon of ["LeatherStitchIcon", "HeatedSeatIcon", "WindowTintIcon", "ShieldPpfIcon", "WheelRimIcon", "WarrantyRibbonIcon", "PhoneIcon", "MessageIcon"]) {
    assert.match(text + pages, new RegExp(`icon=\\{${icon}\\}|<${icon}\\b|icon: ${icon}`), icon);
  }
  for (const legacy of ["build.mjs", "src/index.html", "src/app.js", "src/styles"]) {
    await assert.rejects(fs.access(path.join(root, legacy)), legacy + " should be removed");
  }
});
