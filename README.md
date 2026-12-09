# NW Auto Supreme

**Live site:** https://jelizarovas.github.io/nwautosupreme/

Marketing site and interactive service showcase for **NW Auto Supreme** in Renton, WA (Alea Italian leather, Global Express window tint, XPEL paint protection, smoked tail lights, wheel refinishing, car audio, and convertible tops).

## What is inside

- **Full-bleed studio hero & brand ticker** with a dark scrolling brand ribbon (`Alea Leather`, `Global Window Films`, `XPEL`, `Kenwood`, `JVC`, `Boss`, `AudioControl`, `Soundstream`).
- **Window sticker services builder** (`src/components/WindowSticker.jsx`): Monroney-style optional-equipment sheet with live directional odometer pricing and prefilled quote submission.
- **Rearview mirror window tint simulator** (`src/components/TintSimulator.jsx`): frameless draggable rearview mirror mounted in front of ceramic frit dots, reactive smoked windshield backdrop, scroll-stepped VLT shades (5% to 50%), WA front-legal indicators, and sliding Sedan / SUV previews.
- **Fuel-door wheels & styling showcase** (`src/pages/Home.jsx`, `src/components/BeforeAfter.jsx`): stamped clearcoat bodywork with a fuel-door cutout and before/after comparison for gloss-black wheel refinishing and XPEL smoked tail lights.
- **OEM dashboard interior builder** (`src/components/LeatherBuilder.jsx`): matte-pebble dash with AC vents, piano-black infotainment screen bezel, crossfading leather finishes (Custom diamond, Factory match, OEM front), and illuminated heated-seat rocker switches.
- **Selected work gallery** (`src/components/Catalogue.jsx`): editorial spotlight gallery with crossfading real shop builds, a 5-build thumbnail rail, and a full detail lightbox.
- **Built to last spec grid** (`src/components/Blocks.jsx`): 2x2 architectural warranty and shop commitment ledger.
- **22-item Price Book & multi-route SEO** (`src/pages/PriceBook.jsx`, `src/pages/ServicePage.jsx`, `public/`): all 22 published services, structured JSON-LD (`AutoRepair` + `FAQPage`), `sitemap.xml`, `robots.txt`, `llms.txt`, and `llms-full.txt`.

## Stack

- React 19 + Vite 8 + Tailwind CSS v4
- `@jel/ui` component library (vendored at `vendor/jel-ui.tgz`)
- Node built-in test runner (`node --test`)

## Commands

```bash
npm install
npm run dev       # Start Vite dev server on port 5173
npm test          # Run 23 unit, copy, pricing, SEO, and build tests
npm run build     # Build static site + per-route HTML into dist/
npm run seo       # Regenerate public/llms.txt, llms-full.txt, robots.txt, sitemap.xml
```
