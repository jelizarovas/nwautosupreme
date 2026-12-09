// The site's routes with their per-page title and description. Pure, so the Vite build
// (static route pages, sitemap checks) and the browser router share one table.

// The public origin. Override with SITE_URL at build time if the domain differs.
export const DEFAULT_SITE_URL = "https://nwautosupreme.com";

export const ROUTES = [
  {
    path: "/",
    id: "home",
    label: "Home",
    title: "NW Auto Supreme | Leather seats, window tint and XPEL in Renton, WA",
    description: "Full window tint $399 with a lifetime warranty. Alea heated seats $699. Italian leather from $1,499. XPEL from $799. Call or text our Renton, WA shop: (425) 919-9472.",
  },
  {
    path: "/price-book",
    id: "price-book",
    label: "Price book",
    title: "Price book: 22 services, published prices | NW Auto Supreme",
    description: "Every NW Auto Supreme service with its price: leather from $1,195, heated seats $699, tint from $129, XPEL from $799, radios from $699, convertible tops from $3,499.",
  },
  {
    path: "/services/leather-seats",
    id: "leather-seats",
    label: "Leather seats",
    category: "seats-upholstery",
    title: "Alea leather seats and heated seats in Renton, WA | NW Auto Supreme",
    description: "Alea Italian leather: factory match $1,499, custom diamond stitch from $2,199. Front heated seats $699 with a 3-year / 36,000-mile warranty. Seat repair from $399.",
  },
  {
    path: "/services/window-tint",
    id: "window-tint",
    label: "Window tint",
    category: "window-tint",
    title: "Window tint in Renton, WA: $399 sedan, lifetime warranty | NW Auto Supreme",
    description: "Global Express metalized film. Full sedan $399, SUV $499, front sides from $179. Shades 5% to 50%, 35% is WA front legal. Lifetime warranty.",
  },
  {
    path: "/services/paint-protection",
    id: "paint-protection",
    label: "Paint protection",
    category: "paint-protection-styling",
    title: "XPEL paint protection film in Renton, WA | NW Auto Supreme",
    description: "XPEL PPF: partial front from $799, full hood and fenders from $1,295. Smoked tail lights from $399. Gloss black wheel paint $899.",
  },
  {
    path: "/services/electronics",
    id: "electronics",
    label: "Electronics",
    category: "electronics",
    title: "Car radios, headrest screens and remote start in Renton, WA | NW Auto Supreme",
    description: "Radio replacement from $699 with Kenwood, JVC, Boss and AudioControl. Soundstream 9\" headrest screens from $899. Alarm and remote start $699.",
  },
  {
    path: "/services/convertible-tops",
    id: "convertible-tops",
    label: "Convertible tops",
    category: "convertible-tops",
    title: "Convertible top replacement in Renton, WA | NW Auto Supreme",
    description: "Convertible tops for all makes, models and years, cut from factory-original patterns. From $3,499. Call or text (425) 919-9472.",
  },
  {
    path: "/contact",
    id: "contact",
    label: "Contact",
    title: "Contact | NW Auto Supreme, Renton, WA",
    description: "Call or text NW Auto Supreme at (425) 919-9472 or email nwautosupreme@gmail.com. Send a photo and get a quote. Renton, WA and Greater Seattle.",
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
