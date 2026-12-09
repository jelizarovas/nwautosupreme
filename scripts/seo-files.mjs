// Writes public/llms.txt, llms-full.txt, robots.txt and sitemap.xml from the Price Book.
// Run after changing catalogue.json, routes or FAQ: npm run seo
import fs from "node:fs/promises";
import path from "node:path";
import { buildCatalogue } from "../src/lib/catalogue-format.js";
import { seoFiles } from "../src/lib/llms.js";

const root = path.resolve(import.meta.dirname, "..");
const raw = JSON.parse(await fs.readFile(path.join(root, "src/assets/catalogue.json"), "utf8"));
for (const [name, text] of Object.entries(seoFiles(buildCatalogue(raw)))) {
  await fs.writeFile(path.join(root, "public", name), text);
  console.log("wrote public/" + name);
}
