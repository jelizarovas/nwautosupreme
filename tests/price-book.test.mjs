import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { buildCatalogue } from "../src/lib/catalogue-format.js";

const root = path.resolve(import.meta.dirname, "..");
const read = rel => fs.readFile(path.join(root, rel), "utf8");
const exists = rel => fs.access(path.join(root, rel)).then(() => true, () => false);

const raw = JSON.parse(await read("src/assets/catalogue.json"));
const catalogue = buildCatalogue(raw);
const catalogueSrc = await read("src/components/Catalogue.jsx");
const priceBookSrc = await read("src/pages/PriceBook.jsx");
const priceBookCss = await read("src/components/PriceBook.css");

test("every service has a media choice, and every referenced photo, mask and illustration exists", async () => {
  const media = catalogueSrc.slice(catalogueSrc.indexOf("const ITEM_MEDIA"), catalogueSrc.indexOf("function resolveItemMedia"));
  for (const item of catalogue.items) {
    assert.match(media, new RegExp('"' + item.id + '":'), item.title);
  }
  const assets = catalogueSrc.matchAll(/import\s+\w+\s+from\s+"(\.\.?\/[^"]+\.(?:webp|png|svg))"/g);
  for (const [,asset] of assets) {
    assert.ok(await exists(path.join("src/components", asset)), asset);
  }
});

test("shop photos and finish previews are distinct, and misleading scans stay off the cards", () => {
  assert.doesNotMatch(catalogueSrc, /photo-frame|data-fit=/);
  assert.doesNotMatch(priceBookCss, /filter:\s*blur/);
  assert.match(catalogueSrc, /"Shop photo"/);
  assert.match(catalogueSrc, /"Finish preview"/);
  const entry = id => catalogueSrc.split("\n").find(line => line.includes('"' + id + '":'));
  for (const id of ["item-01", "item-07", "item-12", "item-16"]) assert.match(entry(id), /shop:/);
  for (const id of ["item-02", "item-10", "item-11", "item-17", "item-18"]) {
    assert.match(entry(id), /preview:/);
    assert.match(entry(id), /shop:/);
  }
  assert.doesNotMatch(entry("item-03"), /shop:/);
  for (const id of ["item-04", "item-08", "item-09", "item-14", "item-21", "item-22"]) {
    assert.match(entry(id), /art:|icon:/);
    assert.doesNotMatch(entry(id), /shop:|preview:/);
  }
});

test("Price Book preserves the shared tabs and touch target sizes", () => {
  for (const component of ["Tabs", "TabsList", "TabsTrigger", "TabPanel"]) {
    assert.ok(priceBookSrc.includes("<" + component), component);
  }
  assert.match(priceBookCss, /\.pb-category-list\s*\{[^}]*flex-wrap:\s*wrap/s);
  assert.match(priceBookCss, /\.pb-category-tab\s*\{[^}]*min-height:\s*2\.75rem/s);
  assert.match(priceBookCss, /\.pb-quote-btn\s*\{[^}]*min-height:\s*2\.75rem/s);
  assert.match(priceBookCss, /prefers-reduced-motion:\s*no-preference/);
});
