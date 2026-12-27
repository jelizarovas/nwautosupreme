import { priceFor } from "./site-book.js";
// The site's routes with their per-page title and description. Pure, so the Vite build
// (static route pages, sitemap checks) and the browser router share one table.

// The public origin. Override with SITE_URL at build time if the domain differs.
export const DEFAULT_SITE_URL = "https://nwautosupreme.com";

export const ROUTES = [
  {
    path: "/",
    id: "home",
    label: "Home",
    title: "Auto upholstery and window tint in Renton, WA | NW Auto Supreme",
    description: "Compare prices for custom leather seats, window tint, gloss black wheels, XPEL paint protection, heated seats and remote start at NW Auto Supreme in Renton, WA.",
  },
  {
    path: "/price-book",
    id: "price-book",
    label: "Price book",
    title: "Price book: 22 services, published prices | NW Auto Supreme",
    get description() { return `Every NW Auto Supreme service with its price: leather from ${priceFor(3)}, heated seats ${priceFor(5)}, tint from ${priceFor(13)}, XPEL from ${priceFor(16)}, radios from ${priceFor(19)}, convertible tops from ${priceFor(9)}.`; },
  },
  {
    path: "/services/leather-seats",
    id: "leather-seats",
    label: "Leather seats",
    category: "seats-upholstery",
    title: "Alea leather seats and heated seats in Renton, WA | NW Auto Supreme",
    get description() { return `Alea Italian leather: factory match ${priceFor(2)}, custom diamond stitch from ${priceFor(1)}. Front heated seats ${priceFor(5)} with a 3-year / 36,000-mile warranty. Seat repair from ${priceFor(4)}.`; },
  },
  {
    path: "/services/window-tint",
    id: "window-tint",
    label: "Window tint",
    category: "window-tint",
    get title() { return `Window tint in Renton, WA: ${priceFor(10)} sedan, lifetime warranty | NW Auto Supreme`; },
    get description() { return `Compare Global Express film shades from 5% to 50%. Full tint: ${priceFor(10)} sedan or ${priceFor(11)} SUV. Front side windows from ${priceFor(12)}. Lifetime warranty.`; },
  },
  {
    path: "/services/paint-protection",
    id: "paint-protection",
    label: "Paint protection",
    category: "paint-protection-styling",
    title: "XPEL paint protection film in Renton, WA | NW Auto Supreme",
    get description() { return `XPEL PPF: partial front from ${priceFor(16)}, full hood and fenders from ${priceFor("full")}. Smoked tail lights from ${priceFor(17)}. Gloss black wheel paint ${priceFor(18)}.`; },
  },
  {
    path: "/services/electronics",
    id: "electronics",
    label: "Electronics",
    category: "electronics",
    title: "Car radios, headrest screens and remote start in Renton, WA | NW Auto Supreme",
    get description() { return `Radio replacement from ${priceFor(19)} with Kenwood, JVC, Boss and AudioControl. Soundstream 9" headrest screens from ${priceFor(20)}. Alarm and remote start ${priceFor(21)}.`; },
  },
  {
    path: "/services/convertible-tops",
    id: "convertible-tops",
    label: "Convertible tops",
    category: "convertible-tops",
    title: "Convertible top replacement in Renton, WA | NW Auto Supreme",
    get description() { return `Convertible tops for all makes, models and years, cut from factory-original patterns. From ${priceFor(9)}. Call or text (425) 919-9472.`; },
  },
  {
    path: "/contact",
    id: "contact",
    label: "Contact",
    title: "Contact | NW Auto Supreme, Renton, WA",
    description: "NW Auto Supreme in Renton, WA is open by appointment only. Call or text Carlos at (425) 919-9472 or email nwautosupreme@gmail.com to schedule.",
  },
];

export const NOT_FOUND = {
  path: null,
  id: "not-found",
  label: "Not found",
  title: "Page not found | NW Auto Supreme",
  description: "That page moved. See the price book or call (425) 919-9472.",
};

export const NAV_ROUTES = ["/price-book", "/services/leather-seats", "/services/window-tint", "/services/paint-protection", "/services/electronics", "/contact"];

// "/nwautosupreme/price-book/" with base "/nwautosupreme/" -> "/price-book"
export function normalizePath(pathname, base = "/") {
  let path = String(pathname || "/");
  const b = base.endsWith("/") ? base.slice(0, -1) : base;
  if (b && path.startsWith(b)) path = path.slice(b.length);
  path = path.replace(/\/index\.html$/, "/").replace(/\/{2,}/g, "/");
  if (!path.startsWith("/")) path = "/" + path;
  if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  return path.toLowerCase();
}

export function findRoute(path) {
  return ROUTES.find(route => route.path === path) || null;
}

export function withBase(path, base = "/") {
  const b = base.endsWith("/") ? base.slice(0, -1) : base;
  return (b + path) || "/";
}

export function canonicalUrl(path, siteUrl = DEFAULT_SITE_URL) {
  return siteUrl.replace(/\/$/, "") + (path === "/" ? "/" : path);
}
