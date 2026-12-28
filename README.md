# NW Auto Supreme

**Live site:** https://jelizarovas.github.io/nwautosupreme/

Marketing site and interactive service showcase for **NW Auto Supreme** in Renton, WA (Alea Italian leather, Global Express window tint, XPEL paint protection, smoked tail lights, wheel refinishing, car audio, and convertible tops).

## What is inside

- **Before/after hero** compares upholstery, tint and wheels in a simulated split view. Only the matching mobile or desktop after image is preloaded. The installation cards use smaller copies of the shop photos, with full detail in the gallery.
- **Service cards** (`src/components/ServiceCards.jsx`): six illustrated categories with custom SVG miniatures in `src/components/service-art/`. Combine options into one itemized estimate. Custom work is quoted separately.
- **My estimate** (`src/lib/estimate.js`, `src/components/QuoteDialog.jsx`) combines choices from service cards, previews and the Price Book. Visitors can ask about another category without changing their subtotal. Closing the dialog preserves the draft and photos in memory. Only option IDs, tint choices and category IDs for questions survive a refresh in the same tab. Either Clear all button resets the whole request. Home and business film requests use window details. Quotes that include automotive work require a vehicle. Visits are by appointment only. Visitors can request an appointment, preview or copy their message, and open a draft in their text or email app. Carlos confirms the appointment. Service-page photo links use only that category while preserving the full estimate.
- **Tint simulator** (`src/components/TintSimulator.jsx`): choose sedan or SUV and one shade for all side and rear windows. The initial 35% preview leaves the quote undecided until a shade is chosen. Expand the label to choose separate shades. Collapsing preserves mixed selections.
- **Finish comparisons** (`src/components/BeforeAfter.jsx`, `src/components/LeatherBuilder.jsx`): drag the divider or use the arrow keys, zoom in on wheels, tail lights or upholstery, and choose front and rear heat separately. The selected finish and price carry into the quote. Studio images and swatches illustrate finishes, not customer work.
- **XPEL coverage** (`src/components/PpfEstimator.jsx`): switch packages to see the covered panels highlighted on a generated overhead studio render. The service page also offers styling add-ons. The partial package uses the catalogue price column ($799); confirm the conflicting $749 description with the shop before release.
- **Selected work** (`src/components/Catalogue.jsx`): four installation photos below the homepage hero open the same nine-photo viewer as the full gallery, with swipe and keyboard navigation. The gallery uses 2× WebP restorations in `src/assets/studio/work/` and 128px thumbnails. The restorations blend local Real-ESRGAN upscaling with denoised originals. Price Book cards distinguish shop photos from simulated finish previews and use illustrated rows for services without a suitable photo.
- **Warranties**: Global Express tint and Alea front heated seat terms appear beside the homepage installation photos, in the FAQ and on the contact page.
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
node scripts/customer-journey.mjs  # Offline Chromium, WebKit and Firefox checks with simulated VenPro requests
npm run build     # Build static site + per-route HTML into dist/
npm run seo       # Regenerate public/llms.txt, llms-full.txt, robots.txt, sitemap.xml
```

The offline customer journey requires `playwright-core` and its Chromium, WebKit and Firefox binaries. If Playwright is installed outside this checkout, set `PLAYWRIGHT_CORE` to the absolute path of its `playwright-core` package. The script builds in a temporary directory and intercepts all requests, including quote submissions.
