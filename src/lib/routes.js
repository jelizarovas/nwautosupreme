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
    title: "Prices for auto upgrades in Renton, WA | NW Auto Supreme",
    get description() { return `Compare 20 priced services and 2 custom quotes. OEM front covers from ${priceFor(3)}, factory leather ${priceFor(2)}, full sedan tint ${priceFor(10)}, visor strip ${priceFor(13)}, XPEL from ${priceFor(16)}.`; },
  },
  {
    path: "/services/leather-seats",
    id: "leather-seats",
    label: "Leather seats",
    category: "seats-upholstery",
    title: "Alea leather seats and heated seats in Renton, WA | NW Auto Supreme",
    get description() { return `Alea factory-match leather ${priceFor(2)}, custom diamond stitch from ${priceFor(1)}, OEM front covers from ${priceFor(3)}. Front heated seats ${priceFor(5)} (3-yr/36,000-mi warranty).`; },
  },
  {
    path: "/services/window-tint",
    id: "window-tint",
    label: "Window tint",
    category: "window-tint",
    get title() { return `Window tint in Renton, WA: ${priceFor(10)} sedan, lifetime warranty | NW Auto Supreme`; },
    get description() { return `Compare Global Express film shades from 5% to 50%. Full tint: ${priceFor(10)} sedan or ${priceFor(11)} SUV. Front sides from ${priceFor(12)}, visor strip ${priceFor(13)}. Lifetime warranty.`; },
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

function splitTarget(value) {
  const raw = String(value ?? "");
  const hashIndex = raw.indexOf("#");
  const beforeHash = hashIndex === -1 ? raw : raw.slice(0, hashIndex);
  const hash = hashIndex === -1 ? "" : raw.slice(hashIndex);
  const queryIndex = beforeHash.indexOf("?");
  const pathname = queryIndex === -1 ? beforeHash : beforeHash.slice(0, queryIndex);
  const search = queryIndex === -1 ? "" : beforeHash.slice(queryIndex);
  return { pathname, search, hash };
}

// "/nwautosupreme/price-book/" with base "/nwautosupreme/" -> "/price-book"
export function normalizePath(pathname, base = "/") {
  let path = String(pathname || "/");
  const b = base.endsWith("/") ? base.slice(0, -1) : base;
  if (b && (path === b || path.startsWith(b + "/"))) path = path.slice(b.length);
  path = path.replace(/\/index\.html$/i, "/").replace(/\/{2,}/g, "/");
  if (!path.startsWith("/")) path = "/" + path;
  if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  return path.toLowerCase();
}

// Directory route paths always end with "/" so static hosts serve them without 301 redirects.
// Dotted asset paths like "/llms.txt" or "/sitemap.xml" keep no trailing slash.
export function directoryPath(pathname, base = "/") {
  const normalized = normalizePath(pathname, base);
  if (normalized === "/") return "/";
  const lastSegment = normalized.slice(normalized.lastIndexOf("/") + 1);
  if (lastSegment.includes(".")) return normalized;
  return normalized + "/";
}

export function findRoute(path) {
  return ROUTES.find(route => route.path === path) || null;
}

export function withBase(path, base = "/") {
  const b = base.endsWith("/") ? base.slice(0, -1) : base;
  const { pathname, search, hash } = splitTarget(path);
  const dir = pathname ? directoryPath(pathname, base) : "";
  const combined = dir ? ((b + dir) || "/") : "";
  return combined + search + hash;
}

export function canonicalUrl(path, siteUrl = DEFAULT_SITE_URL) {
  if (path == null || path === "") return null;
  const site = siteUrl.replace(/\/$/, "");
  const { pathname, search, hash } = splitTarget(path);
  const dir = directoryPath(pathname || "/");
  return site + dir + search + hash;
}

// Accessories has no dedicated service page; link directly to its Price Book section anchor.
export function servicePath(item) {
  if (item?.category === "accessories" || item?.route === "/contact") {
    return "/price-book/#pb-group-accessories";
  }
  return directoryPath(item?.route || "/price-book");
}

// Resolves a client-side navigation target into normalized path, directory URL, search and hash.
export function resolveRouteTarget(to, { base = "/", currentPath = "/", currentSearch = "" } = {}) {
  const { pathname, search, hash } = splitTarget(to);
  const nextPath = pathname ? normalizePath(pathname, base) : normalizePath(currentPath, base);
  const nextSearch = pathname ? search : (search || currentSearch);
  const url = withBase(nextPath, base) + nextSearch + hash;
  return {
    path: nextPath,
    search: nextSearch,
    hash: hash.slice(1),
    url,
    samePage: nextPath === normalizePath(currentPath, base),
  };
}
