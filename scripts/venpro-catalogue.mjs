import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import raw from "../src/assets/catalogue.json" with { type: "json" };
import { buildCatalogue } from "../src/lib/catalogue-format.js";
import { serviceOptions } from "../src/lib/quote-details.js";

export function exportCatalogue() {
  const catalogue = buildCatalogue(raw);
  const services = catalogue.categories.flatMap(category => serviceOptions(category).map(line => {
    const item = category.items.find(entry => entry.id === line.item);
    return {
      code: line.id,
      name: line.label,
      category: category.label,
      description: item.options.length ? line.variant : item.description,
      kind: line.price == null ? "quote" : line.from ? "starting" : "fixed",
      price: line.price,
    };
  }));
  return { version: 1, services };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const destination = process.argv[2] || "venpro-catalogue.json";
  const catalogue = exportCatalogue();
  await writeFile(destination, JSON.stringify(catalogue, null, 2) + "\n", { flag: "wx" });
  console.log("Exported " + catalogue.services.length + " services to " + destination);
}
