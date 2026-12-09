import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { buildCatalogue, cleanText, formatPrice, priceLabelFor, resolveService } from "../src/lib/catalogue-format.js";
import { nextThemeState, resolveTheme } from "../src/lib/theme-state.js";

const src = path.resolve(import.meta.dirname, "../src");
const raw = JSON.parse(await fs.readFile(path.join(src, "assets/catalogue.json"), "utf8"));
const catalogue = buildCatalogue(raw);
const exists = file => fs.access(file).then(() => true, () => false);

test("catalogue keeps all 22 items in 6 categories with their price book prices", () => {
  assert.equal(catalogue.items.length, 22);
  assert.deepEqual(
    catalogue.categories.map(c => [c.id, c.count]),
    [["seats-upholstery", 8], ["window-tint", 6], ["paint-protection-styling", 3], ["electronics", 3], ["convertible-tops", 1], ["accessories", 1]],
  );
  for (const item of raw.items) assert.equal(catalogue.items.find(entry => entry.id === item.id).price.amount, item.price.amount ?? null, item.id);
  assert.equal(priceLabelFor("item-01", catalogue), "From $2,199");
  assert.equal(priceLabelFor("item-05", catalogue), "$699");
  assert.equal(priceLabelFor("item-10", catalogue), "$399");
  assert.equal(priceLabelFor("item-11", catalogue), "$499");
  assert.equal(priceLabelFor("item-15", catalogue), "Custom quote");
});

test("price formatting covers starting, fixed and quote prices", () => {
  assert.equal(formatPrice({ type: "starting", amount: 2199 }).label, "From $2,199");
  assert.equal(formatPrice({ type: "fixed", amount: 399.0 }).label, "$399");
  assert.equal(formatPrice({ type: "quote", amount: null }).label, "Custom quote");
  assert.equal(formatPrice(undefined).label, "Custom quote");
});

test("display text has the print typos cleaned up and warranties kept", () => {
  const text = JSON.stringify(catalogue.items);
  for (const typo of [/menalized/i, /Factor original/i, /\bExpel\b/, /Electronicsns/i, /Vechiles/i, /floor matts/i, /Got A rip/]) assert.doesNotMatch(text, typo);
  assert.equal(cleanText("Expel smoke film menalized.."), "XPEL smoke film metalized.");
  assert.match(catalogue.items.find(i => i.id === "item-05").warranty, /36,000/);
  assert.equal(catalogue.items.find(i => i.id === "item-10").warranty, "Lifetime warranty");
  assert.deepEqual(catalogue.items.find(i => i.id === "item-16").options.map(o => [o.name, o.amount]), [["Partial front", 799], ["Full hood & full fenders", 1295]]);
});

test("every catalogue photo exists and the generic accessories collage is omitted", async () => {
  for (const item of catalogue.items) {
    if (item.id === "item-22") { assert.equal(item.image, null); continue; }
    assert.ok(item.image, item.id);
    assert.ok(await exists(path.join(src, "assets", item.image.file)), item.image.file);
    assert.ok(["cover", "contain"].includes(item.image.fit));
  }
});

test("quote preselection resolves item ids, category ids and labels", () => {
  assert.equal(resolveService("item-05", catalogue), "Alea heated seats");
  assert.equal(resolveService("window-tint", catalogue), "Window tint");
  assert.equal(resolveService("XPEL paint protection film", catalogue), "XPEL paint protection film");
  assert.equal(resolveService("Vehicle wrap", catalogue), "");
  assert.equal(resolveService(undefined, catalogue), "");
  assert.equal(new Set(catalogue.items.map(i => i.quoteLabel)).size, 22, "quote labels must be unique");
});

test("theme toggle shows the opposite scheme and clears overrides that match the system", () => {
  assert.deepEqual(nextThemeState("light", "light"), { mode: "dark", store: "dark" });
  assert.deepEqual(nextThemeState("dark", "light"), { mode: "light", store: null });
  assert.deepEqual(nextThemeState("dark", "dark"), { mode: "light", store: "light" });
  assert.equal(resolveTheme("dark", "light"), "dark");
  assert.equal(resolveTheme(null, "dark"), "dark");
  assert.equal(resolveTheme("bogus", "light"), "light");
});
