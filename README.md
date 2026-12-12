# NW Auto Supreme

**Live site:** https://jelizarovas.github.io/nwautosupreme/

Marketing site and interactive service showcase for **NW Auto Supreme** in Renton, WA (Alea Italian leather, Global Express window tint, XPEL paint protection, smoked tail lights, wheel refinishing, car audio, and convertible tops).

## What is inside

- **Before/after hero & brand ticker**: one switch compares upholstery, tint and wheels on the same car. The workshop scene and technicians are AI-generated, not photos of staff or customer work. Only the matching mobile or desktop after image is preloaded on the homepage.
- **Service cards** (`src/components/ServiceCards.jsx`): six illustrated categories with custom SVG miniatures in `src/components/service-art/`. Combine options into one itemized estimate. Custom work is quoted separately.
- **Quote requests** (`src/components/QuoteDialog.jsx`): the optional vehicle field at the bottom of the page prefills the dialog or text draft. The dialog requires a vehicle before review. Visitors can copy the request or open a text or email draft. The site never sends a message itself.
- **Tint simulator** (`src/components/TintSimulator.jsx`): choose sedan or SUV and one shade for all side and rear windows. Expand the label to choose separate shades. Collapsing preserves mixed selections. Scrolling moves the reflection, not the selections.
- **Finish comparisons** (`src/components/BeforeAfter.jsx`, `src/components/LeatherBuilder.jsx`): drag the divider or use the arrow keys, zoom in on wheels, tail lights or upholstery, and choose front and rear heat separately. The selected finish and price carry into the quote. Studio images and swatches illustrate finishes, not customer work.
- **XPEL coverage** (`src/components/PpfEstimator.jsx`): switch packages to see the covered panels highlighted on a generated overhead studio render. The service page also offers styling add-ons. The partial package uses the catalogue price column ($799); confirm the conflicting $749 description with the shop before release.
- **Selected work** (`src/components/Catalogue.jsx`): nine catalogue photos with handwritten labels, swipe and keyboard navigation, and a full-photo viewer. The price-free gallery uses 2× WebP restorations in `src/assets/studio/work/` and 128px thumbnails. The restorations blend local Real-ESRGAN upscaling with denoised originals; the Price Book scans are unchanged.
- **Warranties**: Global Express tint and Alea front heated seat terms appear in the home FAQ and on the contact page.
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
