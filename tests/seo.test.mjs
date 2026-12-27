import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { buildCatalogue } from "../src/lib/catalogue-format.js";
import { findRoute, normalizePath, ROUTES } from "../src/lib/routes.js";
import { routeHead, structuredData } from "../src/lib/seo.js";
import { AI_CRAWLERS, seoFiles } from "../src/lib/llms.js";
import { faqFor } from "../src/data/faq.js";

const root = path.resolve(import.meta.dirname, "..");
const raw = JSON.parse(await fs.readFile(path.join(root, "src/assets/catalogue.json"), "utf8"));
const catalogue = buildCatalogue(raw);

test("the site has the eight routes, each with its own title and description", () => {
  assert.deepEqual(ROUTES.map(r => r.path), ["/", "/price-book", "/services/leather-seats", "/services/window-tint", "/services/paint-protection", "/services/electronics", "/services/convertible-tops", "/contact"]);
  assert.equal(new Set(ROUTES.map(r => r.title)).size, 8);
  assert.equal(new Set(ROUTES.map(r => r.description)).size, 8);
  for (const route of ROUTES) assert.ok(route.description.length <= 170, route.path);
});

test("paths normalize across base paths, trailing slashes and case", () => {
  assert.equal(normalizePath("/price-book/"), "/price-book");
  assert.equal(normalizePath("/nwautosupreme/Services/Window-Tint/", "/nwautosupreme/"), "/services/window-tint");
  assert.equal(normalizePath("/index.html"), "/");
  assert.equal(findRoute("/contact").id, "contact");
  assert.equal(findRoute("/nope"), null);
});

test("JSON-LD has AutoRepair with all 22 offers and a FAQPage", () => {
  const ld = structuredData(catalogue);
  const [business, faq] = ld["@graph"];
  assert.equal(business["@type"], "AutoRepair");
  assert.equal(business.telephone, "+1-425-919-9472");
  assert.equal(business.address.addressLocality, "Renton");
  assert.match(business.description, /by appointment only/i);
  for (const key of ["openingHours", "openingHoursSpecification", "aggregateRating", "review"]) {
    assert.equal(business[key], undefined);
  }
  assert.equal(business.address.streetAddress, undefined);
  assert.equal(business.founder.name, "Carlos Linares");
  const offers = business.hasOfferCatalog.itemListElement.flatMap(c => c.itemListElement);
  assert.equal(offers.length, 22);
  assert.equal(offers.find(o => o.itemOffered.name === "Full window tint, sedan").price, 399);
  assert.equal(offers.find(o => o.itemOffered.name === "Alea custom leather").priceSpecification.minPrice, 2199);
  assert.match(offers.find(o => o.itemOffered.name === "Alea heated seats").warranty.description, /36,000/);
  assert.equal(faq["@type"], "FAQPage");
  assert.deepEqual(faq.mainEntity.map(question => question.name), faqFor("home").map(entry => entry.q));
});

test("route heads rewrite title, description, canonical and Open Graph", () => {
  const html = '<title>x</title><meta name="description" content="x" /><link rel="canonical" href="x" /><meta property="og:title" content="x" /><meta property="og:description" content="x" /><meta property="og:url" content="x" />';
  const out = routeHead(html, findRoute("/services/window-tint"), "https://example.com");
  assert.match(out, /<title>Window tint in Renton/);
  assert.match(out, /canonical" href="https:\/\/example\.com\/services\/window-tint"/);
  assert.match(out, /og:url" content="https:\/\/example\.com\/services\/window-tint"/);
});

test("public llms.txt, llms-full.txt, robots.txt and sitemap.xml match the price book (run npm run seo)", async () => {
  for (const [name, expected] of Object.entries(seoFiles(catalogue))) {
    assert.equal(await fs.readFile(path.join(root, "public", name), "utf8"), expected, `public/${name} is stale`);
  }
  const llms = await fs.readFile(path.join(root, "public/llms.txt"), "utf8");
  assert.match(llms, /by appointment only/i);
  assert.doesNotMatch(llms, /\bhours\b|directions|yelp/i);
  for (const item of catalogue.items) assert.ok(llms.includes(`${item.title}: ${item.price.label}`), item.title);
  for (const fact of ["Carlos Linares", "(425) 919-9472", "Renton", "Greater Seattle", "lifetime warranty", "36,000-mile", "XPEL", "Alea"]) assert.ok(llms.includes(fact), fact);
  const robots = await fs.readFile(path.join(root, "public/robots.txt"), "utf8");
  for (const bot of ["GPTBot", "OAI-SearchBot", "ClaudeBot", "PerplexityBot", "Google-Extended"]) {
    assert.ok(AI_CRAWLERS.includes(bot));
    assert.match(robots, new RegExp(`User-agent: ${bot}\\nAllow: /`));
  }
  assert.match(robots, /Sitemap: https:\/\/.+\/sitemap\.xml/);
  const sitemap = await fs.readFile(path.join(root, "public/sitemap.xml"), "utf8");
  assert.equal(sitemap.match(/<loc>/g).length, 8);
});

test("route heads keep dollar amounts intact", () => {
  const html = '<title>x</title><meta name="description" content="x" />';
  const out = routeHead(html, { path: "/x", title: "From $1,195", description: "Leather from $1,195 and $2 more" });
  assert.match(out, /<title>From \$1,195<\/title>/);
  assert.match(out, /content="Leather from \$1,195 and \$2 more"/);
});
