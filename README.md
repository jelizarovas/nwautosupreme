# NW Auto Supreme

**Live site:** https://jelizarovas.github.io/nwautosupreme/

Marketing site and interactive service showcase for **NW Auto Supreme** in Renton, WA (Alea Italian leather, Global Express window tint, XPEL paint protection, smoked tail lights, wheel refinishing, car audio, and convertible tops).

## What is inside

- **Before/after hero & brand ticker**: one switch compares seat upholstery, window tint and wheel finishes using paired studio crops, not customer photos. Only the matching mobile or desktop after image is preloaded on the homepage.
- **Window sticker** (`src/components/WindowSticker.jsx`): start with an empty estimate, combine services, and see priced options separately from custom work. The quote dialog prepares an itemized request for review, copy, text or email. It never sends a message itself.
- **Tint simulator** (`src/components/TintSimulator.jsx`): choose sedan or SUV, then preview independent front and rear shades. Both start at “Not sure.” Scrolling moves the reflection, not the selections.
- **Finish comparisons** (`src/components/BeforeAfter.jsx`, `src/components/LeatherBuilder.jsx`): drag the divider or use the arrow keys, zoom in on wheels, tail lights or upholstery, and choose front and rear heat separately. Studio images and swatches illustrate finishes, not customer work.
- **XPEL coverage** (`src/components/PpfEstimator.jsx`): switch between partial and full hood and fender coverage on the illustrated car. The service page also offers styling add-ons. The partial package uses the catalogue price column ($799); confirm the conflicting $749 description with the shop before release.
- **Selected work** (`src/components/Catalogue.jsx`): nine catalogue photos, one at a time, with thumbnails, swipe and keyboard navigation and a full-photo viewer. The gallery omits prices. Lightly denoised WebP copies live in `src/assets/studio/work/`; the original scans are unchanged.
- **Warranties** (`src/components/Blocks.jsx`): terms for Global Express tint and Alea front heated seats.
- **22-item Price Book & multi-route SEO** (`src/pages/PriceBook.jsx`, `src/pages/ServicePage.jsx`, `public/`): all 22 published services, structured JSON-LD (`AutoRepair` + `FAQPage`), `sitemap.xml`, `robots.txt`, `llms.txt`, and `llms-full.txt`.

## Stack

- React 19 + Vite 8 + Tailwind CSS v4
- `@jel/ui` component library (vendored at `vendor/jel-ui.tgz`)
- Node built-in test runner (`node --test`)

## Commands

```bash
npm install
npm run dev       # Start Vite dev server on port 5173
npm test          # Run unit, copy, pricing, SEO, and build tests
npm run build     # Build static site + per-route HTML into dist/
npm run seo       # Regenerate public/llms.txt, llms-full.txt, robots.txt, sitemap.xml
```
