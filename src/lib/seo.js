// Structured data and per-route <head> text. Pure: used by vite.config.js at build time
// (index.html JSON-LD, one static HTML file per route) and by the tests.
import { BUSINESS } from "./contact.js";
import { money } from "./catalogue-format.js";
import { faqFor } from "../data/faq.js";
import { canonicalUrl, DEFAULT_SITE_URL, ROUTES, withBase } from "./routes.js";

const SERVICE_CITIES = [
  "Renton",
  "Bellevue",
  "Kent",
  "Tukwila",
  "Burien",
  "SeaTac",
  "Issaquah",
  "Kirkland",
  "Seattle",
];

export function structuredData(catalogue, siteUrl = DEFAULT_SITE_URL, route = ROUTES[0]) {
  const site = siteUrl.replace(/\/$/, "");
  const questions = faqFor(route.id);
  const prices = catalogue.items.flatMap(item => [item.price.amount, ...item.options.map(option => option.amount)]).filter(Number.isFinite);
  const offerFor = item => {
    const offer = {
      "@type": "Offer",
      itemOffered: {
        "@type": "Service",
        name: item.title,
        description: item.description,
        category: item.categoryLabel,
        ...(item.brands.length ? { brand: item.brands.map(name => ({ "@type": "Brand", name })) } : {}),
      },
      url: site + item.route,
      availability: "https://schema.org/InStock",
      areaServed: BUSINESS.area,
    };
    if (item.price.amount != null) {
      offer.priceCurrency = "USD";
      offer.priceSpecification = {
        "@type": "PriceSpecification",
        priceCurrency: "USD",
        ...(item.price.kind === "starting" ? { minPrice: item.price.amount } : { price: item.price.amount }),
      };
      if (item.price.kind === "fixed") offer.price = item.price.amount;
    }
    if (item.warranty) offer.warranty = { "@type": "WarrantyPromise", description: item.warranty };
    return offer;
  };
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AutoRepair",
        "@id": site + "/#business",
        name: BUSINESS.name,
        url: site + "/",
        description: `Alea leather and heated seats, seat repair, custom upholstery, Global Express window tint with a lifetime warranty, XPEL paint protection, wheel paint, car electronics, convertible tops and truck accessories in Renton, WA. ${BUSINESS.visitPolicy}.`,
        telephone: BUSINESS.phoneLd,
        email: BUSINESS.email,
        logo: site + "/logo-page-2.png",
        image: site + "/og-image.jpg",
        ...(prices.length ? { priceRange: money(Math.min(...prices)) + " - " + money(Math.max(...prices)) } : {}),
        address: { "@type": "PostalAddress", addressLocality: BUSINESS.city, addressRegion: BUSINESS.region, addressCountry: "US" },
        areaServed: [
          ...SERVICE_CITIES.map(name => ({ "@type": "City", name })),
          { "@type": "AdministrativeArea", name: "Greater Seattle" },
        ],
        knowsAbout: [
          "Automotive window tinting",
          "Alea Italian leather seat upholstery",
          "Carbon-fiber heated seat installation",
          "XPEL paint protection film (PPF)",
          "XPEL smoked tail light film",
          "Gloss black wheel refinishing",
          "Convertible top replacement",
          "Car audio and remote start installation",
        ],
        founder: { "@type": "Person", name: BUSINESS.owner, telephone: BUSINESS.phoneLd },
        contactPoint: { "@type": "ContactPoint", telephone: BUSINESS.phoneLd, email: BUSINESS.email, contactType: "customer service", name: BUSINESS.owner, areaServed: "US", availableLanguage: "English" },
        brand: ["Alea Leather", "Global Window Films", "XPEL", "Kenwood", "JVC", "Boss", "AudioControl", "Soundstream"].map(name => ({ "@type": "Brand", name })),
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "NW Auto Supreme price book",
          numberOfItems: catalogue.items.length,
          itemListElement: catalogue.categories.map(category => ({
            "@type": "OfferCatalog",
            name: category.label,
            itemListElement: category.items.map(offerFor),
          })),
        },
      },
      ...(questions.length ? [{
        "@type": "FAQPage",
        "@id": canonicalUrl(route.path, site) + `#faq-${route.id}`,
        mainEntity: questions.map(entry => ({
          "@type": "Question",
          name: entry.q,
          acceptedAnswer: { "@type": "Answer", text: entry.a },
        })),
      }] : []),
      {
        "@type": "WebSite",
        "@id": site + "/#website",
        url: site + "/",
        name: BUSINESS.name,
        publisher: { "@id": site + "/#business" },
      },
    ],
  };
}

export function breadcrumbData(route, siteUrl = DEFAULT_SITE_URL) {
  if (!route?.path || route.path === "/") return null;
  const items = [
    { "@type": "ListItem", position: 1, name: "Home", item: canonicalUrl("/", siteUrl) },
    { "@type": "ListItem", position: 2, name: route.label, item: canonicalUrl(route.path, siteUrl) },
  ];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items,
  };
}

const escapeAttr = value => String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escapeHtml = value => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Semantic static HTML pre-rendered into #root at build time so non-JS AI search crawlers and bots
// read every heading, service, price, warranty, and FAQ directly from raw HTML before React mounts.
export function prerenderRouteHtml(route, catalogue, base = "/") {
  const nav = ROUTES.map(r => `<a href="${escapeAttr(withBase(r.path, base))}">${escapeHtml(r.label)}</a>`).join(" | ");
  const renderItems = items =>
    `<ul>${items
      .map(
        item =>
          `<li><h3>${escapeHtml(item.title)} (${escapeHtml(item.price.label)})</h3><p>${escapeHtml(item.description)}</p>${item.warranty ? `<p>Warranty: ${escapeHtml(item.warranty)}</p>` : ""}</li>`,
      )
      .join("")}</ul>`;

  const faqs = faqFor(route.id);
  const faqHtml = faqs.length
    ? `<section><h2 id="faq-${route.id}">Common questions</h2>${faqs.map(entry => `<details><summary>${escapeHtml(entry.q)}</summary><p>${escapeHtml(entry.a)}</p></details>`).join("")}</section>`
    : "";

  let body = "";
  if (route.id === "not-found") {
    body = `<h1>Page not found</h1><a href="${escapeAttr(withBase("/price-book", base))}">Open the price book</a>`;
  } else if (route.path === "/") {
    body = `<h1>The options you wish came standard.</h1>
      <p>Swap cloth seats for heated leather, tint the windows or add remote start without trading in your car.</p>
      <section><h2>What we install</h2>${renderItems(catalogue.items)}</section>
      ${faqHtml}`;
  } else if (route.path === "/price-book") {
    body = `<h1>NW Auto Supreme price book (${catalogue.items.length} services)</h1>
      <p>${escapeHtml(route.description)}</p>
      ${catalogue.categories.map(cat => `<section><h2>${escapeHtml(cat.label)}</h2>${renderItems(cat.items)}</section>`).join("")}`;
  } else if (route.category) {
    const cat = catalogue.categories.find(c => c.id === route.category);
    body = `<h1>${escapeHtml(route.label)} in Renton, WA</h1>
      <p>${escapeHtml(route.description)}</p>
      ${cat ? `<section><h2>Published ${escapeHtml(cat.label.toLowerCase())} services</h2>${renderItems(cat.items)}</section>` : ""}
      ${faqHtml}`;
  } else {
    body = `<h1>Contact ${escapeHtml(BUSINESS.name)} in Renton, WA</h1>
      <p>${escapeHtml(route.description)}</p>
      <p>Call or text <a href="tel:${escapeAttr(BUSINESS.phoneLd)}">${escapeHtml(BUSINESS.phone)}</a> or email <a href="mailto:${escapeAttr(BUSINESS.email)}">${escapeHtml(BUSINESS.email)}</a>.</p>
      ${faqHtml}`;
  }

  return `<header><nav aria-label="Main">${nav}</nav></header><main>${body}</main><footer><p>${escapeHtml(BUSINESS.name)} · Renton, WA · ${escapeHtml(BUSINESS.visitPolicy)} · Serving ${SERVICE_CITIES.join(", ")} · <a href="tel:${escapeAttr(BUSINESS.phoneLd)}">${escapeHtml(BUSINESS.phone)}</a></p></footer>`;
}

// Rewrites the built index.html's title, description, canonical, Open Graph, and optional breadcrumb JSON-LD for one route.
export function routeHead(html, route, siteUrl = DEFAULT_SITE_URL) {
  const url = canonicalUrl(route.path || "/", siteUrl);
  const crumbs = breadcrumbData(route, siteUrl);
  const crumbTag = crumbs
    ? `\n    <script type="application/ld+json">\n${JSON.stringify(crumbs, null, 2).replace(/</g, "\\u003c")}\n    </script>\n  </head>`
    : "\n  </head>";
  // Replacer functions, never "$1" strings: prices like "$1,195" would read as backreferences.
  const attr = (pattern, value) => text => text.replace(pattern, (_, start, end) => start + escapeAttr(value) + end);
  return [
    text => text.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escapeAttr(route.title)}</title>`),
    attr(/(<meta name="description" content=")[^"]*(")/, route.description),
    attr(/(<meta property="og:title" content=")[^"]*(")/, route.title),
    attr(/(<meta property="og:description" content=")[^"]*(")/, route.description),
    attr(/(<meta property="og:url" content=")[^"]*(")/, url),
    attr(/(<link rel="canonical" href=")[^"]*(")/, url),
    text => (crumbs ? text.replace(/\s*<\/head>/, () => crumbTag) : text),
  ].reduce((text, step) => step(text), html);
}

export function sitemapXml(routes, siteUrl = DEFAULT_SITE_URL, lastmod) {
  const urls = routes.map(route => `  <url>\n    <loc>${canonicalUrl(route.path, siteUrl)}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ""}\n    <priority>${route.path === "/" ? "1.0" : "0.8"}</priority>\n  </url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}
