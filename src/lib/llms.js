// Builds public/llms.txt, public/llms-full.txt, public/robots.txt and public/sitemap.xml from the
// Price Book and route table. `npm run seo` writes them; the tests check the files match.
import { BUSINESS } from "./contact.js";
import { priceFor } from "./site-book.js";
import { FAQ } from "../data/faq.js";
import { canonicalUrl, DEFAULT_SITE_URL, ROUTES, servicePath } from "./routes.js";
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
    `- Visits: ${BUSINESS.visitPolicy}. Contact Carlos to schedule and wait for confirmation before visiting.`,
    `- Website: ${site}/`,
  ].join("\n");
}

function pricingSummary(catalogue) {
  const total = catalogue.items.length;
  const priced = catalogue.items.filter(item => item.price.amount != null).length;
  const quoted = total - priced;
  return { total, priced, quoted };
}

function pricingNotes(catalogue) {
  const { total, priced, quoted } = pricingSummary(catalogue);
  return [
    `${total} services total: ${priced} have published fixed or starting prices and ${quoted} are custom quotes (commercial and residential window film, and truck and car accessories).`,
    `Full side and rear window tint costs ${priceFor(10)} for a sedan or ${priceFor(11)} for an SUV. Front side windows start at ${priceFor(12)}. ${priceFor(13)} is a windshield sun visor strip only.`,
    `OEM replacement covers for both front seats start at ${priceFor(3)}. Alea factory-match leather is ${priceFor(2)}. Custom diamond-stitch Alea leather starts at ${priceFor(1)}.`,
    `XPEL partial front protection starts at ${priceFor(16)}. Full hood and full fenders start at ${priceFor("full")}.`,
  ];
}

const priceLine = item => {
  const extraOptions = item.options.length > 1
    ? `; ${item.options.slice(1).map(option => `${option.name.toLowerCase()} ${option.price.toLowerCase()}`).join("; ")}`
    : "";
  return `${item.price.label}${item.unit ? ` (${item.unit.toLowerCase()})` : ""}${extraOptions}${item.warranty ? `, ${item.warranty.toLowerCase()}` : ""}`;
};

export function llmsTxt(catalogue, siteUrl = DEFAULT_SITE_URL) {
  const site = siteUrl.replace(/\/$/, "");
  const { total, priced, quoted } = pricingSummary(catalogue);
  const pages = ROUTES.map(route => `- [${route.label}](${canonicalUrl(route.path, site)}): ${route.description}`).join("\n");
  const services = catalogue.categories.map(category => `### ${category.label}\n\n${category.items.map(item => `- ${item.title}: ${priceLine(item)}`).join("\n")}`).join("\n\n");
  return `# ${BUSINESS.name}

> ${BUSINESS.name} is an auto upholstery, window tint, paint protection and car electronics shop in ${BUSINESS.city}, ${BUSINESS.region}, run by ${BUSINESS.owner}. Of its ${total} services, ${priced} have published fixed or starting prices and ${quoted} are priced by custom quote. Visits are by appointment only. Call or text ${BUSINESS.phone}.

## Contact

${contactBlock(site)}

## Pricing notes

${pricingNotes(catalogue).map(line => `- ${line}`).join("\n")}

## Warranties

${WARRANTIES.map(line => `- ${line}`).join("\n")}

## Brands

${BRANDS}

## Services and prices (${total} services: ${priced} priced, ${quoted} custom quote)

${services}

## Pages

${pages}

## Optional

- [Full details](${site}/llms-full.txt): every service with its description, specs and FAQ
`;
}

export function llmsFullTxt(catalogue, siteUrl = DEFAULT_SITE_URL) {
  const site = siteUrl.replace(/\/$/, "");
  const { total, priced, quoted } = pricingSummary(catalogue);
  const sections = catalogue.categories.map(category => {
    const items = category.items.map(item => {
      const lines = [
        `### ${item.title}`,
        "",
        `- Price: ${item.price.label}`,
        item.unit ? `- Unit: ${item.unit}` : null,
        item.variant ? `- Variant: ${item.variant}` : null,
        item.warranty ? `- Warranty: ${item.warranty}` : null,
        item.brands.length ? `- Brands: ${item.brands.join(", ")}` : null,
        ...item.specs.map(spec => `- ${spec.label}: ${spec.value}`),
        ...item.options.map(option => `- Option, ${option.name}: ${option.price}${option.covers ? ` (covers ${option.covers})` : ""}`),
        `- Page: ${canonicalUrl(servicePath(item), site)}`,
        "",
        item.description,
      ];
      return lines.filter(line => line !== null).join("\n");
    }).join("\n\n");
    return `## ${category.label}\n\n${category.blurb}\n\n${items}`;
  }).join("\n\n");
  const faq = FAQ.map(entry => `### ${entry.q}\n\n${entry.a}`).join("\n\n");
  return `# ${BUSINESS.name}: full price book

> All ${total} services ${BUSINESS.name} offers in ${BUSINESS.city}, ${BUSINESS.region}: ${priced} with published fixed or starting prices and ${quoted} quoted by project. Final pricing depends on the vehicle or project and is confirmed before work starts.

## Contact

${contactBlock(site)}

## Pricing notes

${pricingNotes(catalogue).map(line => `- ${line}`).join("\n")}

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
