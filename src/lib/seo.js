// Structured data and per-route <head> text. Pure: used by vite.config.js at build time
// (index.html JSON-LD, one static HTML file per route) and by the tests.
import { BUSINESS, SMS, TEL } from "./contact.js";
import { money } from "./catalogue-format.js";
import { HERO, serviceIntro } from "./page-copy.js";
import { faqFor } from "../data/faq.js";
import { canonicalUrl, DEFAULT_SITE_URL, ROUTES, servicePath, withBase } from "./routes.js";

const VERIFIED_CITY = `${BUSINESS.city}, ${BUSINESS.region}`;
const VERIFIED_BRANDS = ["Alea Leather", "Global Window Films", "XPEL", "Kenwood", "JVC", "Boss", "AudioControl", "Soundstream"];

function offersFor(item, site) {
  const url = canonicalUrl(servicePath(item), site);
  const brand = item.brands.length ? { brand: item.brands.map(name => ({ "@type": "Brand", name })) } : {};
  const warranty = item.warranty ? { warranty: { "@type": "WarrantyPromise", description: item.warranty } } : {};

  if (item.options.length) {
    return item.options.map(option => {
      const starting = option.price.startsWith("From ");
      const description = option.covers
        ? `${option.name} covers ${option.covers}.`
        : `${item.title} (${option.name}).`;
      const offer = {
        "@type": "Offer",
        name: `${item.title}, ${option.name}`,
        itemOffered: {
          "@type": "Service",
          name: `${item.title}, ${option.name}`,
          description,
          category: item.categoryLabel,
          ...brand,
        },
        url,
        availability: "https://schema.org/InStock",
        areaServed: VERIFIED_CITY,
        ...warranty,
      };
      if (option.amount != null) {
        offer.priceCurrency = "USD";
        offer.priceSpecification = {
          "@type": "PriceSpecification",
          priceCurrency: "USD",
          ...(starting ? { minPrice: option.amount } : { price: option.amount }),
        };
        if (!starting) offer.price = option.amount;
      }
      return offer;
    });
  }

  const offer = {
    "@type": "Offer",
    itemOffered: {
      "@type": "Service",
      name: item.title,
      description: item.description,
      category: item.categoryLabel,
      ...brand,
    },
    url,
    availability: "https://schema.org/InStock",
    areaServed: VERIFIED_CITY,
    ...warranty,
  };
  if (item.price.amount != null) {
    offer.priceCurrency = "USD";
    offer.priceSpecification = {
      "@type": "PriceSpecification",
      priceCurrency: "USD",
      ...(item.price.kind === "starting" ? { minPrice: item.price.amount } : { price: item.price.amount }),
    };
    if (item.price.kind === "fixed") offer.price = item.price.amount;
  } else {
    offer.description = "Custom quote. Final price depends on the vehicle or project and is confirmed before work starts.";
  }
  return [offer];
}

export function structuredData(catalogue, siteUrl = DEFAULT_SITE_URL, route = ROUTES[0]) {
  const site = siteUrl.replace(/\/$/, "");
  const missing = !route?.path || route.id === "not-found";
  if (missing) {
    return {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebSite",
          "@id": site + "/#website",
          url: site + "/",
          name: BUSINESS.name,
        },
      ],
    };
  }

  const questions = faqFor(route.id);
  const scopedCategories = route.category
    ? catalogue.categories.filter(category => category.id === route.category)
    : route.id === "contact"
      ? []
      : catalogue.categories;
  const scopedCatalog = scopedCategories.map(category => ({
    "@type": "OfferCatalog",
    name: category.label,
    itemListElement: category.items.flatMap(item => offersFor(item, site)),
  }));
  const offerCount = scopedCatalog.reduce((sum, category) => sum + category.itemListElement.length, 0);
  const prices = catalogue.items.map(item => item.price.amount).filter(Number.isFinite);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AutoRepair",
        "@id": site + "/#business",
        name: BUSINESS.name,
        url: site + "/",
        description: `Alea leather and heated seats, seat repair, custom upholstery, Global Express window tint with a lifetime warranty, XPEL paint protection, wheel paint, car electronics, convertible tops and truck accessories in ${VERIFIED_CITY}. ${BUSINESS.visitPolicy}.`,
        telephone: BUSINESS.phoneLd,
        email: BUSINESS.email,
        logo: site + "/logo-page-2.png",
        image: site + "/og-image.jpg",
        ...(prices.length ? { priceRange: "From " + money(Math.min(...prices)) } : {}),
        address: { "@type": "PostalAddress", addressLocality: BUSINESS.city, addressRegion: BUSINESS.region, addressCountry: "US" },
        areaServed: { "@type": "City", name: BUSINESS.city },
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
        contactPoint: {
          "@type": "ContactPoint",
          telephone: BUSINESS.phoneLd,
          email: BUSINESS.email,
          contactType: "customer service",
          name: BUSINESS.owner,
          areaServed: VERIFIED_CITY,
          availableLanguage: "English",
        },
        brand: VERIFIED_BRANDS.map(name => ({ "@type": "Brand", name })),
        ...(scopedCatalog.length ? {
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: route.category ? `${BUSINESS.name}: ${scopedCategories[0].label}` : "NW Auto Supreme price book",
            numberOfItems: offerCount,
            itemListElement: scopedCatalog,
          },
        } : {}),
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

// This first screen also works when the bundle is slow or JavaScript is off.
function staticHero(base, image) {
  const [first, second, third] = HERO.lines.map(escapeHtml);
  return `<section id="hero" class="studio-dark relative overflow-hidden" aria-labelledby="hero-title">
    <div class="hero-layout wrap">
      <div class="hero-copy relative flex flex-col items-start">
        <a class="hero-location" href="${escapeAttr(withBase("/contact", base))}">${escapeHtml(VERIFIED_CITY)} · ${escapeHtml(BUSINESS.visitPolicy)}</a>
        <h1 id="hero-title" class="m-0 text-white">${first} <br>${second} <br><span>${third}</span></h1>
        <p class="hero-intro m-0">${escapeHtml(HERO.intro)}</p>
        <div class="hero-actions mt-1 flex flex-wrap items-center gap-x-6 gap-y-2 sm:gap-x-7">
          <a href="#services-title" class="static-browse">Browse services</a>
          <a href="${SMS}" class="inline-flex min-h-11 items-center text-sm font-semibold text-white sm:text-base">Text Carlos</a>
        </div>
      </div>
      <div class="hero-comparison">
        <picture>
          <source media="(max-width: 600px)" srcset="${escapeAttr(image("hero-after-mobile.webp"))}">
          <img src="${escapeAttr(image("hero-after.webp"))}" width="1440" height="870" fetchpriority="high" alt="${escapeAttr(HERO.alt)}">
        </picture>
        <span class="preview-note">Simulated preview</span>
        <a class="hero-switch static-price-link" href="${escapeAttr(withBase("/price-book", base))}">View price book</a>
      </div>
    </div>
  </section>`;
}

export function prerenderRouteHtml(route, catalogue, base = "/", image = name => name) {
  const nav = ROUTES.map(r => `<a href="${escapeAttr(withBase(r.path, base))}">${escapeHtml(r.label)}</a>`).join("");
  const home = route.path === "/";
  const logo = (file, className) => `<img src="${escapeAttr(image(file))}" width="346" height="176" class="${className} h-[56px] w-auto sm:h-[68px]" ${home ? "" : 'loading="lazy"'} alt="">`;
  const header = `<header class="site-header static-nav${home ? " studio-dark" : ""}"${home ? " data-over-hero" : ""}><div class="wrap site-nav flex items-center justify-between">
    <a href="${escapeAttr(withBase("/", base))}" aria-label="NW Auto Supreme home">${home ? "" : logo("logo-page-2.svg", "logo-light")}${logo("logo-reverse-white.svg", "logo-dark")}</a>
    <a href="${escapeAttr(withBase("/price-book", base))}">Price book</a>
    <a href="${TEL}">Call Carlos</a>
  </div></header>`;
  const renderItems = items =>
    `<ul>${items
      .map(item => {
        const meta = [item.unit, item.warranty].filter(Boolean).join(" · ");
        const optionsHtml = item.options.length
          ? `<ul>${item.options.map(option => `<li>${escapeHtml(option.name)}: ${escapeHtml(option.price)}${option.covers ? ` (${escapeHtml(option.covers)})` : ""}</li>`).join("")}</ul>`
          : "";
        return `<li><h3>${escapeHtml(item.title)} (${escapeHtml(item.price.label)})</h3>${meta ? `<p>${escapeHtml(meta)}</p>` : ""}<p>${escapeHtml(item.description)}</p>${optionsHtml}</li>`;
      })
      .join("")}</ul>`;

  const pricedCount = catalogue.items.filter(item => item.price.amount != null).length;
  const quoteCount = catalogue.items.length - pricedCount;
  const faqs = faqFor(route.id);
  const faqHtml = faqs.length
    ? `<section><h2 id="faq-${route.id}">Common questions</h2>${faqs.map(entry => `<details><summary>${escapeHtml(entry.q)}</summary><p>${escapeHtml(entry.a)}</p></details>`).join("")}</section>`
    : "";
  const warrantiesHtml = `<section><h2>Warranties</h2><dl><dt>Global Express window tint</dt><dd>Lifetime</dd><dt>Alea front heated seats</dt><dd>3 years or 36,000 miles</dd></dl></section>`;

  let body = "";
  if (route.id === "not-found") {
    body = `<h1>Page not found</h1><p><a href="${escapeAttr(withBase("/price-book", base))}">Open the price book</a> | <a href="${escapeAttr(withBase("/", base))}">Home</a></p>`;
  } else if (home) {
    body = `${warrantiesHtml}
      <section><h2 id="services-title">What we install</h2><p>${pricedCount} services with published fixed or starting prices and ${quoteCount} custom-quote services.</p>${renderItems(catalogue.items)}</section>
      <section><h2>Brands we install</h2><p>${escapeHtml(VERIFIED_BRANDS.join(", "))}</p></section>
      ${faqHtml}`;
  } else if (route.path === "/price-book") {
    body = `<h1>Price book</h1>
      <p>Select a service for details. Prices marked "From" vary by vehicle. ${pricedCount} services have published fixed or starting prices and ${quoteCount} are custom quotes.</p>
      ${catalogue.categories.map(cat => `<section aria-labelledby="pb-group-${escapeAttr(cat.id)}"><h2 id="pb-group-${escapeAttr(cat.id)}">${escapeHtml(cat.label)}</h2><p>${escapeHtml(cat.blurb)}</p>${renderItems(cat.items)}</section>`).join("")}`;
  } else if (route.category) {
    const cat = catalogue.categories.find(c => c.id === route.category);
    const intro = serviceIntro(route.id);
    body = `<p>${escapeHtml(route.label)}</p>
      <h1>${escapeHtml(intro?.h1 || route.label)}</h1>
      <p>${escapeHtml(intro?.lede || route.description)}</p>
      ${cat ? `<section><h2>Prices</h2>${renderItems(cat.items)}</section>` : ""}
      ${faqHtml}`;
  } else {
    body = `<h1>Contact our ${escapeHtml(BUSINESS.city)} shop</h1>
      <p>Tell ${escapeHtml(BUSINESS.owner)} about your project. He can help you choose a finish, check pricing and plan the work.</p>
      <p>${escapeHtml(BUSINESS.visitPolicy)}. Wait for Carlos to confirm your appointment before you visit.</p>
      <p>Call or text <a href="tel:${escapeAttr(BUSINESS.phoneLd)}">${escapeHtml(BUSINESS.phone)}</a> or email <a href="mailto:${escapeAttr(BUSINESS.email)}">${escapeHtml(BUSINESS.email)}</a>.</p>
      ${warrantiesHtml}
      ${faqHtml}`;
  }

  return `${header}<main id="main">${home ? staticHero(base, image) : ""}<div class="wrap static-copy">${body}</div></main>
    <footer class="wrap static-copy"><nav aria-label="Main">${nav}</nav><p>${escapeHtml(BUSINESS.name)} · ${escapeHtml(VERIFIED_CITY)} · ${escapeHtml(BUSINESS.visitPolicy)} · <a href="tel:${escapeAttr(BUSINESS.phoneLd)}">${escapeHtml(BUSINESS.phone)}</a> · <a href="mailto:${escapeAttr(BUSINESS.email)}">${escapeHtml(BUSINESS.email)}</a></p></footer>`;
}

// Rewrites the built index.html's title, description, canonical, Open Graph, and optional breadcrumb JSON-LD for one route.
export function routeHead(html, route, siteUrl = DEFAULT_SITE_URL) {
  const missing = !route?.path || route.id === "not-found";
  const url = missing ? null : canonicalUrl(route.path, siteUrl);
  const crumbs = missing ? null : breadcrumbData(route, siteUrl);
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
    text => (url ? attr(/(<meta property="og:url" content=")[^"]*(")/, url)(text) : text.replace(/\s*<meta property="og:url"[^>]*>/g, "")),
    text => (url ? attr(/(<link rel="canonical" href=")[^"]*(")/, url)(text) : text.replace(/\s*<link rel="canonical"[^>]*>/g, "")),
    text => (crumbs ? text.replace(/\s*<\/head>/, () => crumbTag) : text),
  ].reduce((text, step) => step(text), html);
}

export function sitemapXml(routes, siteUrl = DEFAULT_SITE_URL, lastmod) {
  const urls = routes.map(route => `  <url>\n    <loc>${canonicalUrl(route.path, siteUrl)}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ""}\n    <priority>${route.path === "/" ? "1.0" : "0.8"}</priority>\n  </url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}
