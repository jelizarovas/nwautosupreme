// Builds public/llms.txt, public/llms-full.txt, public/robots.txt and public/sitemap.xml from the
// Price Book and route table. `npm run seo` writes them; the tests check the files match.
import { BUSINESS } from "./contact.js";
import { FAQ } from "../data/faq.js";
import { canonicalUrl, DEFAULT_SITE_URL, ROUTES } from "./routes.js";
import { sitemapXml } from "./seo.js";

const WARRANTIES = [
  "Window tint (Global Express film by Global Window Films): lifetime warranty.",
  "Alea front heated seats: 3-year or 36,000-mile warranty.",
];

const BRANDS = "Alea Leather (Italian top-grain leather), Global Window Films (Global Express metalized film), XPEL, Kenwood, JVC, Boss, AudioControl, Soundstream";

function contactBlock(site) {
  return [
    `- Business: ${BUSINESS.name}, an auto upholstery, window tint, paint protection and car electronics shop`,
    `- Owner and contact: ${BUSINESS.owner}`,
    `- Phone and text: ${BUSINESS.phone} (${BUSINESS.phoneLd})`,
    `- Email: ${BUSINESS.email}`,
    `- Location: ${BUSINESS.city}, ${BUSINESS.region}, USA`,
    `- Visits: ${BUSINESS.visitPolicy}. Contact Carlos to schedule.`,
    `- Service area: Renton, WA and Greater Seattle`,
    `- Website: ${site}/`,
  ].join("\n");
}

const priceLine = item => `${item.price.label}${item.unit ? ` (${item.unit.toLowerCase()})` : ""}${item.warranty ? `, ${item.warranty.toLowerCase()}` : ""}`;

export function llmsTxt(catalogue, siteUrl = DEFAULT_SITE_URL) {
  const site = siteUrl.replace(/\/$/, "");
  const pages = ROUTES.map(route => `- [${route.label}](${canonicalUrl(route.path, site)}): ${route.description}`).join("\n");
  const services = catalogue.categories.map(category => `### ${category.label}\n\n${category.items.map(item => `- ${item.title}: ${priceLine(item)}`).join("\n")}`).join("\n\n");
  return `# ${BUSINESS.name}

> ${BUSINESS.name} is an auto upholstery, window tint, paint protection and car electronics shop in ${BUSINESS.city}, ${BUSINESS.region}, run by ${BUSINESS.owner}. It publishes prices for all ${catalogue.items.length} services. Call or text ${BUSINESS.phone}.

## Contact

${contactBlock(site)}

## Warranties

${WARRANTIES.map(line => `- ${line}`).join("\n")}

## Brands

${BRANDS}

## Services and prices (${catalogue.items.length})

${services}

## Pages

${pages}

## Optional

- [Full details](${site}/llms-full.txt): every service with its description, specs and FAQ
`;
}

export function llmsFullTxt(catalogue, siteUrl = DEFAULT_SITE_URL) {
  const site = siteUrl.replace(/\/$/, "");
  const sections = catalogue.categories.map(category => {
    const items = category.items.map(item => {
      const lines = [
        `### ${item.title}`,
        "",
        `- Price: ${item.price.label}`,
        item.unit ? `- Unit: ${item.unit}` : null,
        item.variant ? `- Fit: ${item.variant}` : null,
        item.warranty ? `- Warranty: ${item.warranty}` : null,
        item.brands.length ? `- Brands: ${item.brands.join(", ")}` : null,
        ...item.specs.map(spec => `- ${spec.label}: ${spec.value}`),
        ...item.options.map(option => `- Option, ${option.name}: ${option.price}${option.covers ? ` (covers ${option.covers})` : ""}`),
        `- Page: ${site}${item.route}`,
        "",
        item.description,
      ];
      return lines.filter(line => line !== null).join("\n");
    }).join("\n\n");
    return `## ${category.label}\n\n${category.blurb}\n\n${items}`;
  }).join("\n\n");
  const faq = FAQ.map(entry => `### ${entry.q}\n\n${entry.a}`).join("\n\n");
  return `# ${BUSINESS.name}: full price book

> Every service ${BUSINESS.name} offers in ${BUSINESS.city}, ${BUSINESS.region}, with its published price. Final price depends on the vehicle and is confirmed before work starts.

## Contact

${contactBlock(site)}

## Warranties

${WARRANTIES.map(line => `- ${line}`).join("\n")}
- Tint shades refer to film alone. Check the existing glass and the requirements for each window before choosing a shade.

## Brands

${BRANDS}

${sections}

## Frequently asked questions

${faq}
`;
}

export const AI_CRAWLERS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "PerplexityBot", "Google-Extended", "Applebot-Extended"];

export function robotsTxt(siteUrl = DEFAULT_SITE_URL) {
  const site = siteUrl.replace(/\/$/, "");
  return `# ${BUSINESS.name}. Search engines and AI assistants are welcome.
User-agent: *
Allow: /

${AI_CRAWLERS.map(bot => `User-agent: ${bot}\nAllow: /`).join("\n\n")}

Sitemap: ${site}/sitemap.xml
`;
}

export function seoFiles(catalogue, siteUrl = DEFAULT_SITE_URL) {
  return {
    "llms.txt": llmsTxt(catalogue, siteUrl),
    "llms-full.txt": llmsFullTxt(catalogue, siteUrl),
    "robots.txt": robotsTxt(siteUrl),
    "sitemap.xml": sitemapXml(ROUTES, siteUrl),
  };
}
