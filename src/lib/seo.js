// Structured data and per-route <head> text. Pure: used by vite.config.js at build time
// (index.html JSON-LD, one static HTML file per route) and by the tests.
import { BUSINESS } from "./contact.js";
import { FAQ } from "../data/faq.js";
import { canonicalUrl, DEFAULT_SITE_URL } from "./routes.js";

export function structuredData(catalogue, siteUrl = DEFAULT_SITE_URL) {
  const site = siteUrl.replace(/\/$/, "");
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
        description: "Alea leather and heated seats, seat repair, custom upholstery, Global Express window tint with a lifetime warranty, XPEL paint protection, wheel paint, car electronics, convertible tops and truck accessories in Renton, WA.",
        telephone: BUSINESS.phoneLd,
        email: BUSINESS.email,
        logo: site + "/logo-page-2.png",
        image: site + "/og-image.jpg",
        priceRange: "$129 - $6,999",
        address: { "@type": "PostalAddress", addressLocality: BUSINESS.city, addressRegion: BUSINESS.region, addressCountry: "US" },
        areaServed: [
          { "@type": "City", name: "Renton" },
          { "@type": "AdministrativeArea", name: "Greater Seattle" },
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
      {
        "@type": "FAQPage",
        "@id": site + "/#faq",
        mainEntity: FAQ.map(entry => ({
          "@type": "Question",
          name: entry.q,
          acceptedAnswer: { "@type": "Answer", text: entry.a },
        })),
      },
    ],
  };
}

const escapeAttr = value => String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Rewrites the built index.html's title, description, canonical and Open Graph tags for one route.
export function routeHead(html, route, siteUrl = DEFAULT_SITE_URL) {
  const url = canonicalUrl(route.path || "/", siteUrl);
  // Replacer functions, never "$1" strings: prices like "$1,195" would read as backreferences.
  const attr = (pattern, value) => text => text.replace(pattern, (_, start, end) => start + escapeAttr(value) + end);
  return [
    text => text.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escapeAttr(route.title)}</title>`),
    attr(/(<meta name="description" content=")[^"]*(")/, route.description),
    attr(/(<meta property="og:title" content=")[^"]*(")/, route.title),
    attr(/(<meta property="og:description" content=")[^"]*(")/, route.description),
    attr(/(<meta property="og:url" content=")[^"]*(")/, url),
    attr(/(<link rel="canonical" href=")[^"]*(")/, url),
  ].reduce((text, step) => step(text), html);
}

export function sitemapXml(routes, siteUrl = DEFAULT_SITE_URL, lastmod) {
  const urls = routes.map(route => `  <url>\n    <loc>${canonicalUrl(route.path, siteUrl)}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ""}\n    <priority>${route.path === "/" ? "1.0" : "0.8"}</priority>\n  </url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}
