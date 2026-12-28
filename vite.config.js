import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { buildCatalogue } from "./src/lib/catalogue-format.js";
import { DEFAULT_SITE_URL, NOT_FOUND, ROUTES } from "./src/lib/routes.js";
import { prerenderRouteHtml, routeHead, structuredData } from "./src/lib/seo.js";

const root = path.dirname(fileURLToPath(import.meta.url));
const SITE_URL = (process.env.SITE_URL || DEFAULT_SITE_URL).replace(/\/$/, "");
const BASE = process.env.BASE_PATH || "/";

// index.html gets the AutoRepair + OfferCatalog + FAQPage JSON-LD from the Price Book, and the
// build writes one static HTML file per route (own title, description, canonical) plus 404.html,
// so every URL loads directly on static hosting and crawlers see each page's own head.
function sitePages() {
  let outDir = "dist";
  const images = new Map();
  const graphTag = (catalogue, route) => {
    const graph = JSON.stringify(structuredData(catalogue, SITE_URL, route)).replace(/</g, "\\u003c");
    return `<script type="application/ld+json">${graph}</script>`;
  };
  return {
    name: "nwas-site-pages",
    configResolved(config) { outDir = path.resolve(config.root, config.build.outDir); },
    writeBundle(_, bundle) {
      // Reuse the exact fingerprinted files requested by React and the responsive preload.
      for (const asset of Object.values(bundle)) {
        if (asset.type !== "asset") continue;
        for (const name of asset.names) images.set(name, BASE + asset.fileName);
      }
    },
    transformIndexHtml(html) {
      const raw = JSON.parse(fs.readFileSync(path.join(root, "src/assets/catalogue.json"), "utf8"));
      return html
        .replace("<!-- structured-data -->", () => graphTag(buildCatalogue(raw)))
        .replace(/href="\/(favicon[^"]*|apple-touch-icon\.png|llms\.txt|sitemap\.xml)"/g, (_, asset) => `href="${BASE}${asset}"`)
        .replaceAll(DEFAULT_SITE_URL, SITE_URL);
    },
    closeBundle() {
      const indexFile = path.join(outDir, "index.html");
      if (!fs.existsSync(indexFile)) return;
      const raw = JSON.parse(fs.readFileSync(path.join(root, "src/assets/catalogue.json"), "utf8"));
      const catalogue = buildCatalogue(raw);
      const html = fs.readFileSync(indexFile, "utf8");
      const image = name => {
        if (!images.has(name)) throw new Error(`Missing first-paint asset: ${name}`);
        return images.get(name);
      };
      const injectBody = (doc, route) =>
        doc.replace('<div id="root"></div>', () => `<div id="root">${prerenderRouteHtml(route, catalogue, BASE, image)}</div>`);
      const homeRoute = ROUTES.find(route => route.path === "/");
      const homeHtml = homeRoute ? injectBody(routeHead(html, homeRoute, SITE_URL), homeRoute) : html;
      fs.writeFileSync(indexFile, homeHtml);
      const secondary = html.replace(/\s*<link rel="preload" as="image"[^>]*hero-after[^>]*>/g, "");
      for (const route of [...ROUTES, NOT_FOUND]) {
        if (route.path === "/") continue;
        const missing = route === NOT_FOUND;
        const dir = path.join(outDir, route.path || "");
        fs.mkdirSync(dir, { recursive: true });
        const page = secondary.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => graphTag(catalogue, route));
        const doc = injectBody(routeHead(page, route, SITE_URL), route);
        fs.writeFileSync(path.join(dir, missing ? "404.html" : "index.html"), missing ? doc.replace("</head>", '<meta name="robots" content="noindex" /></head>') : doc);
      }
      if (SITE_URL !== DEFAULT_SITE_URL) {
        for (const file of ["sitemap.xml", "robots.txt", "llms.txt", "llms-full.txt"]) {
          const target = path.join(outDir, file);
          if (fs.existsSync(target)) fs.writeFileSync(target, fs.readFileSync(target, "utf8").replaceAll(DEFAULT_SITE_URL, SITE_URL));
        }
      }
    },
  };
}

function externalDependencyMaps() {
  let depsDir;
  return {
    name: "nwas-external-dependency-maps",
    apply: "serve",
    configResolved(config) { depsDir = path.resolve(config.cacheDir, "deps"); },
    transform(code, id) {
      const file = id.split("?")[0];
      if (!file.endsWith(".js") || path.dirname(path.resolve(file)) !== depsDir) return;
      if (!fs.existsSync(`${file}.map`)) return;
      return { code: `${code}\n//# sourceMappingURL=${path.basename(file)}.map`, map: { mappings: "" } };
    },
  };
}

export default defineConfig({
  base: BASE,
  define: { __SITE_URL__: JSON.stringify(SITE_URL) },
  plugins: [react(), tailwindcss(), externalDependencyMaps(), sitePages()],
  optimizeDeps: {
    extensions: [".jsx"],
    include: ["@jel/ui", "@jel/ui/overlays/overlays.jsx"],
  },
  resolve: {
    // One React (and one copy of each shared peer) for the app and @jel/ui.
    dedupe: ["react", "react-dom", "react-icons", "framer-motion", "clsx", "tailwind-merge", "@dnd-kit/core", "react-markdown"],
  },
  server: { host: true, port: 5173 },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    assetsInlineLimit: 0,
    rolldownOptions: {
      // The library marks its client modules "use client" for RSC hosts; a client-only bundle drops it.
      onwarn(warning, warn) { if (warning.code !== "MODULE_LEVEL_DIRECTIVE") warn(warning); },
    },
  },
});
