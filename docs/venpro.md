# NW Auto Supreme and VenPro

The site keeps its shop photos, service pages, interactive estimates, appointment-only wording and direct text and email options. With a complete connection, the shop reads current prices from VenPro when the page loads. Customers can send a request to the VenPro inbox, attach up to three photos and ask for an appointment. Carlos confirms pricing and scheduling separately.

## Prepare the shop

1. Run `node scripts/venpro-catalogue.mjs <new-file.json>` from this repository. The script refuses to overwrite an existing file. It exports the same choices as the quote dialog. The 22 Price Book entries become 23 options because partial and full XPEL coverage have separate codes.
2. After the VenPro website feature is released, select the correct business in VenPro, then open **Requests → Settings**. Import the JSON as drafts. Review pricing and publish the intended rows in **Catalogue**. The existing partial XPEL price follows the Price Book price column. Keep item codes and price types stable.
3. In Website settings, enter the origin of the hosted shop. The current GitHub Pages origin is `https://jelizarovas.github.io`. Its path `/nwautosupreme/` is excluded. An origin covers all paths on that host. For a dedicated shop domain, configure the exact HTTPS origin customers use. Save and enable requests. Check the business name and catalogue on the public link.
4. Set the GitHub Actions repository variable `VENPRO_SITE_KEY` to the public key from this business. The Pages workflow supplies it to Vite as `VITE_VENPRO_SITE_KEY`. Rebuild and publish the site only after release approval. No employee credentials or Firebase private keys belong on this site.
5. Verify the shop's **Online** option, displayed prices, optional photos, confirmation reference and corresponding **Requests** entry. Check direct text and email handoffs without sending test messages. Staff follow up separately and confirm approval before job creation.

## Availability and maintenance

- When the key is absent the site does not contact VenPro. A timeout, disabled site, missing service, changed price type or duplicate code leaves the bundled Price Book and text/email flow available. No fallback sends a message automatically. Removing the repository variable and rebuilding restores that mode permanently.
- Live prices are applied as one complete snapshot. The server rechecks each selection at submission. Retry an unchanged request with the same ID after uncertain delivery. A price change requires a refresh and review. A customer gets a confirmation only after a saved reference is returned.
- The bundled Price Book remains the offline fallback and the source for static HTML and search metadata at build time. Keep it up to date when changing prices in VenPro. Unpublishing a VenPro service alone does not remove shop marketing pages. Update the local shop content and rebuild for changes to the advertised service range.
- For local testing, use the VenPro demo emulators and a test business. Set `VITE_VENPRO_LOCAL_ORIGIN` to the local VenPro dev origin and `VITE_VENPRO_SITE_KEY` to the demo business key. Allow the shop dev origin in that business. Production bundles target `https://venpro.app` exclusively. Test with `npm test` and a Pages build using `BASE_PATH=/nwautosupreme/` and `SITE_URL=https://jelizarovas.github.io/nwautosupreme`.
