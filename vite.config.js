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
// @jel/ui is linked from ../jel/packages/ui (JSX source). Vite follows the link to its real path,
// so the dev server must be allowed to read it.
const jelUi = fs.realpathSync(path.join(root, "node_modules/@jel/ui"));
const SITE_URL = (process.env.SITE_URL || DEFAULT_SITE_URL).replace(/\/$/, "");
const BASE = process.env.BASE_PATH || "/";

// index.html gets the AutoRepair + OfferCatalog + FAQPage JSON-LD from the Price Book, and the
// build writes one static HTML file per route (own title, description, canonical) plus 404.html,
// so every URL loads directly on static hosting and crawlers see each page's own head.
function sitePages() {
  let outDir = "dist";
  return {
    name: "nwas-site-pages",
    configResolved(config) { outDir = path.resolve(config.root, config.build.outDir); },
    transformIndexHtml(html) {
      const raw = JSON.parse(fs.readFileSync(path.join(root, "src/assets/catalogue.json"), "utf8"));
      const ld = JSON.stringify(structuredData(buildCatalogue(raw), SITE_URL), null, 2).replace(/</g, "\\u003c");
      return html
        .replace("<!-- structured-data -->", () => `<script type="application/ld+json">\n${ld}\n    </script>`)
        .replace(/href="\/(favicon[^"]*|apple-touch-icon\.png|llms\.txt|sitemap\.xml)"/g, (_, asset) => `href="${BASE}${asset}"`)
        .replaceAll(DEFAULT_SITE_URL, SITE_URL);
    },
    closeBundle() {
      const indexFile = path.join(outDir, "index.html");
      if (!fs.existsSync(indexFile)) return;
      const raw = JSON.parse(fs.readFileSync(path.join(root, "src/assets/catalogue.json"), "utf8"));
      const catalogue = buildCatalogue(raw);
      const html = fs.readFileSync(indexFile, "utf8");
      const injectBody = (doc, route) =>
        doc.replace('<div id="root"></div>', () => `<div id="root">${prerenderRouteHtml(route, catalogue, BASE)}</div>`);
      const homeRoute = ROUTES.find(route => route.path === "/");
      const homeHtml = homeRoute ? injectBody(html, homeRoute) : html;
      fs.writeFileSync(indexFile, homeHtml);
      for (const route of ROUTES) {
        if (route.path === "/") continue;
        const dir = path.join(outDir, route.path);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, "index.html"), injectBody(routeHead(html, route, SITE_URL), route));
      }
      fs.writeFileSync(path.join(outDir, "404.html"), homeHtml.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${NOT_FOUND.title}</title>`));
      if (SITE_URL !== DEFAULT_SITE_URL) {
        for (const file of ["sitemap.xml", "robots.txt", "llms.txt", "llms-full.txt"]) {
          const target = path.join(outDir, file);
          if (fs.existsSync(target)) fs.writeFileSync(target, fs.readFileSync(target, "utf8").replaceAll(DEFAULT_SITE_URL, SITE_URL));
        }
      }
    },
  };
}

export default defineConfig({
  base: BASE,
  define: { __SITE_URL__: JSON.stringify(SITE_URL) },
  plugins: [react(), tailwindcss(), sitePages()],
  optimizeDeps: { exclude: ["@jel/ui"] },
  resolve: {
    // One React (and one copy of each shared peer) for the app and @jel/ui.
    dedupe: ["react", "react-dom", "react-icons", "framer-motion", "clsx", "tailwind-merge", "@dnd-kit/core", "react-markdown"],
  },
  server: { host: true, port: 5173, fs: { allow: [root, jelUi] } },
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
