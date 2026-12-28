import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { buildCatalogue } from "../src/lib/catalogue-format.js";
import {
  canonicalUrl,
  directoryPath,
  findRoute,
  normalizePath,
  NOT_FOUND,
  resolveRouteTarget,
  ROUTES,
  servicePath,
  withBase,
} from "../src/lib/routes.js";
import { breadcrumbData, prerenderRouteHtml, routeHead, structuredData } from "../src/lib/seo.js";
import { AI_CRAWLERS, seoFiles } from "../src/lib/llms.js";
import { faqFor } from "../src/data/faq.js";

const root = path.resolve(import.meta.dirname, "..");
const raw = JSON.parse(await fs.readFile(path.join(root, "src/assets/catalogue.json"), "utf8"));
const catalogue = buildCatalogue(raw);
const UNCONFIRMED_AREAS = /\b(Bellevue|Kent|Tukwila|Burien|SeaTac|Issaquah|Kirkland|Seattle|Greater Seattle)\b/i;

test("the site has the eight routes, each with accurate title and description", () => {
  assert.deepEqual(ROUTES.map(r => r.path), ["/", "/price-book", "/services/leather-seats", "/services/window-tint", "/services/paint-protection", "/services/electronics", "/services/convertible-tops", "/contact"]);
  assert.equal(new Set(ROUTES.map(r => r.title)).size, 8);
  assert.equal(new Set(ROUTES.map(r => r.description)).size, 8);
  for (const route of ROUTES) {
    assert.ok(route.description.length <= 170, `${route.path} description too long (${route.description.length})`);
    assert.doesNotMatch(route.title, UNCONFIRMED_AREAS, route.path);
    assert.doesNotMatch(route.description, UNCONFIRMED_AREAS, route.path);
  }
  const pb = findRoute("/price-book");
  assert.match(pb.description, /20 priced services and 2 custom quotes/i);
  assert.match(pb.description, /OEM front covers from \$1,195/i);
  assert.match(pb.description, /factory leather \$1,499/i);
  assert.match(pb.description, /full sedan tint \$399/i);
  assert.match(pb.description, /visor strip \$129/i);
  assert.doesNotMatch(pb.description, /tint from \$129/i);
  const tint = findRoute("/services/window-tint");
  assert.match(tint.description, /\$399 sedan/);
  assert.match(tint.description, /visor strip \$129/i);
});

test("paths normalize cleanly and directory URLs standardize trailing slashes while preserving base, query and hash", () => {
  assert.equal(normalizePath("/price-book/"), "/price-book");
  assert.equal(normalizePath("/nwautosupreme/Services/Window-Tint/", "/nwautosupreme/"), "/services/window-tint");
  assert.equal(normalizePath("/nwautosupreme", "/nwautosupreme/"), "/");
  assert.equal(normalizePath("/nwautosupreme-other/", "/nwautosupreme/"), "/nwautosupreme-other");
  assert.equal(normalizePath("/index.html"), "/");
  assert.equal(findRoute("/contact").id, "contact");
  assert.equal(findRoute("/nope"), null);

  assert.equal(directoryPath("/"), "/");
  assert.equal(directoryPath("/price-book"), "/price-book/");
  assert.equal(directoryPath("/price-book/"), "/price-book/");
  assert.equal(directoryPath("/llms.txt"), "/llms.txt");

  assert.equal(withBase("/", "/nwautosupreme/"), "/nwautosupreme/");
  assert.equal(withBase("/price-book", "/nwautosupreme/"), "/nwautosupreme/price-book/");
  assert.equal(withBase("/price-book?category=window-tint", "/nwautosupreme/"), "/nwautosupreme/price-book/?category=window-tint");
  assert.equal(withBase("/price-book#pb-group-accessories", "/nwautosupreme/"), "/nwautosupreme/price-book/#pb-group-accessories");
  assert.equal(withBase("/#featured-title", "/nwautosupreme/"), "/nwautosupreme/#featured-title");
  assert.equal(withBase("#services-title", "/nwautosupreme/"), "#services-title");
  assert.equal(withBase("/llms.txt", "/nwautosupreme/"), "/nwautosupreme/llms.txt");

  assert.equal(canonicalUrl("/", "https://example.com/nwautosupreme"), "https://example.com/nwautosupreme/");
  assert.equal(canonicalUrl("/price-book", "https://example.com/nwautosupreme"), "https://example.com/nwautosupreme/price-book/");
  assert.equal(canonicalUrl("/price-book#pb-group-accessories", "https://example.com/nwautosupreme"), "https://example.com/nwautosupreme/price-book/#pb-group-accessories");
  assert.equal(canonicalUrl("/price-book?category=accessories", "https://example.com/nwautosupreme"), "https://example.com/nwautosupreme/price-book/?category=accessories");
  assert.equal(canonicalUrl(null, "https://example.com"), null);

  const navQuery = resolveRouteTarget("/price-book?category=window-tint", { base: "/nwautosupreme/", currentPath: "/" });
  assert.deepEqual(navQuery, {
    path: "/price-book",
    search: "?category=window-tint",
    hash: "",
    url: "/nwautosupreme/price-book/?category=window-tint",
    samePage: false,
  });

  const navHash = resolveRouteTarget("#pb-group-accessories", {
    base: "/nwautosupreme/",
    currentPath: "/price-book",
    currentSearch: "?category=accessories",
  });
  assert.deepEqual(navHash, {
    path: "/price-book",
    search: "?category=accessories",
    hash: "pb-group-accessories",
    url: "/nwautosupreme/price-book/?category=accessories#pb-group-accessories",
    samePage: true,
  });

  const accessory = catalogue.items.find(item => item.id === "item-22");
  assert.equal(servicePath(accessory), "/price-book/#pb-group-accessories");
});

test("home JSON-LD has verified Renton AutoRepair, 23 structured offers (XPEL $799/$1,295 + quote-only), and FAQPage", () => {
  const ld = structuredData(catalogue, "https://jelizarovas.github.io/nwautosupreme", ROUTES[0]);
  const rawLd = JSON.stringify(ld);
  assert.doesNotMatch(rawLd, UNCONFIRMED_AREAS);

  const [business, faq] = ld["@graph"];
  assert.equal(business["@type"], "AutoRepair");
  assert.equal(business.telephone, "+1-425-919-9472");
  assert.equal(business.address.addressLocality, "Renton");
  assert.equal(business.address.streetAddress, undefined);
  assert.deepEqual(business.areaServed, { "@type": "City", name: "Renton" });
  assert.match(business.description, /by appointment only/i);
  for (const key of ["openingHours", "openingHoursSpecification", "aggregateRating", "review"]) {
    assert.equal(business[key], undefined);
  }
  assert.equal(business.founder.name, "Carlos Linares");

  const offers = business.hasOfferCatalog.itemListElement.flatMap(c => c.itemListElement);
  assert.equal(business.hasOfferCatalog.numberOfItems, 23);
  assert.equal(offers.length, 23);
  assert.equal(offers.find(o => o.itemOffered.name === "Full window tint, sedan").price, 399);
  assert.equal(offers.find(o => o.itemOffered.name === "Alea custom leather").priceSpecification.minPrice, 2199);
  assert.match(offers.find(o => o.itemOffered.name === "Alea heated seats").warranty.description, /36,000/);

  const xpelPartial = offers.find(o => o.itemOffered.name === "XPEL paint protection film, Partial front");
  const xpelFull = offers.find(o => o.itemOffered.name === "XPEL paint protection film, Full hood & full fenders");
  assert.equal(xpelPartial?.priceSpecification?.minPrice, 799);
  assert.equal(xpelFull?.priceSpecification?.minPrice, 1295);
  assert.equal(xpelPartial?.url, "https://jelizarovas.github.io/nwautosupreme/services/paint-protection/");
  assert.equal(xpelFull?.url, "https://jelizarovas.github.io/nwautosupreme/services/paint-protection/");

  const accessoriesOffer = offers.find(o => o.itemOffered.name === "Truck and car accessories");
  const buildingFilmOffer = offers.find(o => o.itemOffered.name === "Commercial and residential film");
  assert.equal(accessoriesOffer?.url, "https://jelizarovas.github.io/nwautosupreme/price-book/#pb-group-accessories");
  assert.equal(accessoriesOffer?.price, undefined);
  assert.equal(accessoriesOffer?.priceSpecification, undefined);
  assert.match(accessoriesOffer?.description, /custom quote/i);
  assert.equal(buildingFilmOffer?.price, undefined);
  assert.match(buildingFilmOffer?.description, /custom quote/i);

  for (const offer of offers) {
    assert.equal(offer.areaServed, "Renton, WA");
    assert.match(offer.url, /\/(#[\w-]+)?$/, `offer url missing trailing slash: ${offer.url}`);
  }

  assert.equal(faq["@type"], "FAQPage");
  assert.equal(faq["@id"], "https://jelizarovas.github.io/nwautosupreme/#faq-home");
  assert.deepEqual(faq.mainEntity.map(question => question.name), faqFor("home").map(entry => entry.q));
});

test("JSON-LD scopes service pages, contact, and omits full offer graph on missing pages", () => {
  const ppfLd = structuredData(catalogue, "https://example.com", findRoute("/services/paint-protection"));
  const ppfBiz = ppfLd["@graph"].find(node => node["@type"] === "AutoRepair");
  const ppfOffers = ppfBiz.hasOfferCatalog.itemListElement.flatMap(c => c.itemListElement);
  assert.equal(ppfOffers.length, 4);
  assert.equal(ppfLd["@graph"].find(node => node["@type"] === "FAQPage")["@id"], "https://example.com/services/paint-protection/#faq-paint-protection");

  const contactLd = structuredData(catalogue, "https://example.com", findRoute("/contact"));
  const contactBiz = contactLd["@graph"].find(node => node["@type"] === "AutoRepair");
  assert.equal(contactBiz.hasOfferCatalog, undefined);
  assert.equal(contactLd["@graph"].find(node => node["@type"] === "FAQPage")["@id"], "https://example.com/contact/#faq-contact");

  const notFoundLd = structuredData(catalogue, "https://example.com", NOT_FOUND);
  assert.deepEqual(notFoundLd["@graph"].map(node => node["@type"]), ["WebSite"]);
  assert.equal(JSON.stringify(notFoundLd).includes("OfferCatalog"), false);
  assert.equal(JSON.stringify(notFoundLd).includes("FAQPage"), false);
});

test("route heads emit trailing-slash canonical/og:url/breadcrumbs and strip them on missing pages", () => {
  const html = '<head><title>x</title><meta name="description" content="x" /><link rel="canonical" href="x" /><meta property="og:title" content="x" /><meta property="og:description" content="x" /><meta property="og:url" content="x" /></head>';
  const out = routeHead(html, findRoute("/services/window-tint"), "https://example.com");
  assert.match(out, /<title>Window tint in Renton/);
  assert.match(out, /canonical" href="https:\/\/example\.com\/services\/window-tint\/"/);
  assert.match(out, /og:url" content="https:\/\/example\.com\/services\/window-tint\/"/);
  assert.match(out, /"item": "https:\/\/example\.com\/services\/window-tint\/"/);

  const crumbs = breadcrumbData(findRoute("/price-book"), "https://example.com/nwautosupreme");
  assert.equal(crumbs.itemListElement[0].item, "https://example.com/nwautosupreme/");
  assert.equal(crumbs.itemListElement[1].item, "https://example.com/nwautosupreme/price-book/");

  const missing = routeHead(html, NOT_FOUND, "https://example.com");
  assert.match(missing, /<title>Page not found \| NW Auto Supreme<\/title>/);
  assert.doesNotMatch(missing, /rel="canonical"/);
  assert.doesNotMatch(missing, /property="og:url"/);
  assert.doesNotMatch(missing, /BreadcrumbList/);
});

test("route heads keep dollar amounts intact", () => {
  const html = '<title>x</title><meta name="description" content="x" />';
  const out = routeHead(html, { path: "/x", title: "From $1,195", description: "Leather from $1,195 and $2 more" });
  assert.match(out, /<title>From \$1,195<\/title>/);
  assert.match(out, /content="Leather from \$1,195 and \$2 more"/);
});

test("prerendered fallback HTML aligns interactive H1s, prices, directory links, and verified Renton scope", () => {
  const expectedH1 = {
    home: "The options you wish came standard.",
    "price-book": "Price book",
    "leather-seats": "Factory-match leather for $1,499.",
    "window-tint": "Full window tint from $399.",
    "paint-protection": "XPEL paint protection from $799.",
    electronics: "Radios, screens and remote start.",
    "convertible-tops": "A new convertible top from $3,499.",
    contact: "Contact our Renton shop",
    "not-found": "Page not found",
  };
  for (const route of [...ROUTES, NOT_FOUND]) {
    const html = prerenderRouteHtml(route, catalogue, "/nwautosupreme/");
    const headings = [...html.matchAll(/<h1\b[^>]*>(.*?)<\/h1>/g)];
    assert.deepEqual(headings.map(match => match[1].replace(/<[^>]+>/g, "")), [expectedH1[route.id]], route.id);
    assert.doesNotMatch(html, UNCONFIRMED_AREAS, `unconfirmed area in ${route.id}`);
    const navHrefs = [...html.matchAll(/<a href="(\/nwautosupreme[^"]*)"/g)].map(m => m[1]);
    for (const href of navHrefs) {
      assert.match(href, /\/$/, `prerendered link missing trailing slash: ${href}`);
    }
  }
  const pbHtml = prerenderRouteHtml(findRoute("/price-book"), catalogue, "/nwautosupreme/");
  assert.ok(pbHtml.includes('id="pb-group-accessories"'));
  assert.ok(pbHtml.includes("Full hood &amp; full fenders: From $1,295"));
  assert.ok(pbHtml.includes("20 services have published fixed or starting prices and 2 are custom quotes"));
});

test("public llms.txt, llms-full.txt, robots.txt and sitemap.xml match the price book (run npm run seo)", async () => {
  for (const [name, expected] of Object.entries(seoFiles(catalogue))) {
    assert.equal(await fs.readFile(path.join(root, "public", name), "utf8"), expected, `public/${name} is stale`);
  }
  const llms = await fs.readFile(path.join(root, "public/llms.txt"), "utf8");
  assert.match(llms, /by appointment only/i);
  assert.match(llms, /20 have published fixed or starting prices and 2 are priced by custom quote/i);
  assert.match(llms, /\$129 is a windshield sun visor strip only/i);
  assert.match(llms, /OEM replacement covers for both front seats start at \$1,195/i);
  assert.match(llms, /Alea factory-match leather is \$1,499/i);
  assert.match(llms, /full hood and full fenders start at \$1,295/i);
  assert.doesNotMatch(llms, /\bhours\b|directions|yelp/i);
  assert.doesNotMatch(llms, UNCONFIRMED_AREAS);
  for (const item of catalogue.items) assert.ok(llms.includes(`- ${item.title}: ${item.price.label}`), item.title);
  for (const fact of ["Carlos Linares", "(425) 919-9472", "Renton", "lifetime warranty", "36,000-mile", "XPEL", "Alea"]) assert.ok(llms.includes(fact), fact);
  const pagesSection = llms.split("## Pages")[1].split("## Optional")[0];
  const pageUrls = [...pagesSection.matchAll(/^- \[[^\]]+\]\((https:\/\/[^)]+)\):/gm)].map(m => m[1]);
  assert.equal(pageUrls.length, 8);
  for (const pageUrl of pageUrls) {
    assert.match(pageUrl, /\/$/, `llms.txt page link missing trailing slash: ${pageUrl}`);
  }
  assert.ok(llms.includes("[Full details](https://nwautosupreme.com/llms-full.txt)"));

  const llmsFull = await fs.readFile(path.join(root, "public/llms-full.txt"), "utf8");
  assert.doesNotMatch(llmsFull, UNCONFIRMED_AREAS);
  assert.match(llmsFull, /20 with published fixed or starting prices and 2 quoted by project/i);
  assert.ok(llmsFull.includes("- Page: https://nwautosupreme.com/price-book/#pb-group-accessories"));
  assert.doesNotMatch(llmsFull, /- Page: https:\/\/nwautosupreme\.com\/contact\/?\s/);
  for (const section of llmsFull.split(/^### /m).slice(1)) {
    const fitLines = section.match(/^- Fit:/gm) || [];
    assert.ok(fitLines.length <= 1, `duplicate Fit line in llms-full.txt section: ${section.slice(0, 60)}`);
  }
  for (const [, pageUrl] of llmsFull.matchAll(/^- Page: (https:\/\/.+)$/gm)) {
    assert.match(pageUrl, /\/(#[\w-]+)?$/, `llms-full.txt page link missing trailing slash: ${pageUrl}`);
  }

  const robots = await fs.readFile(path.join(root, "public/robots.txt"), "utf8");
  for (const bot of ["GPTBot", "OAI-SearchBot", "ClaudeBot", "PerplexityBot", "Google-Extended"]) {
    assert.ok(AI_CRAWLERS.includes(bot));
    assert.match(robots, new RegExp(`User-agent: ${bot}\\nAllow: /`));
  }
  assert.match(robots, /Sitemap: https:\/\/.+\/sitemap\.xml/);

  const sitemap = await fs.readFile(path.join(root, "public/sitemap.xml"), "utf8");
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  assert.equal(locs.length, 8);
  for (const loc of locs) assert.match(loc, /\/$/, `sitemap loc missing trailing slash: ${loc}`);
});
