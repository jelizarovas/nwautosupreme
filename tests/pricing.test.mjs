import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { buildCatalogue } from "../src/lib/catalogue-format.js";
import { leatherQuote, ppfQuote, tintQuote, TINT_SHADES } from "../src/lib/pricing.js";

const raw = JSON.parse(await fs.readFile(path.resolve(import.meta.dirname, "../src/assets/catalogue.json"), "utf8"));
const catalogue = buildCatalogue(raw);

test("tint simulator offers the five Global Express shades with 35% marked WA front legal", () => {
  assert.deepEqual(TINT_SHADES.map(s => s.vlt), [5, 15, 20, 35, 50]);
  assert.equal(TINT_SHADES.find(s => s.vlt === 35).label, "35% (WA front legal)");
  for (const shade of TINT_SHADES) {
    const quote = tintQuote(catalogue, { shade: shade.id });
    assert.equal(quote.glareCut, 100 - shade.vlt);
    assert.equal(quote.frontLegal, shade.vlt > 24);
    assert.ok(quote.darkness > 0 && quote.darkness < 1);
  }
  assert.ok(tintQuote(catalogue, { shade: "5" }).darkness > tintQuote(catalogue, { shade: "50" }).darkness, "darker shade darkens more");
});

test("tint price follows the vehicle: sedan $399, SUV $499", () => {
  assert.equal(tintQuote(catalogue, { vehicle: "sedan" }).price, 399);
  assert.equal(tintQuote(catalogue, { vehicle: "suv" }).price, 499);
  assert.equal(tintQuote(catalogue, { vehicle: "suv" }).service, "Full window tint, SUV");
  assert.match(tintQuote(catalogue, { shade: "20", vehicle: "suv" }).notes, /20%.*SUV.*\$499/);
});

test("leather builder adds Alea tiers and heated seats", () => {
  assert.equal(leatherQuote(catalogue, { tier: "diamond" }).total, 2199);
  assert.equal(leatherQuote(catalogue, { tier: "factory" }).total, 1499);
  assert.equal(leatherQuote(catalogue, { tier: "oem" }).total, 1195);
  assert.equal(leatherQuote(catalogue, { tier: "factory" }).from, false);
  const full = leatherQuote(catalogue, { tier: "diamond", addons: ["front", "rear"] });
  assert.equal(full.total, 2199 + 699 + 999);
  assert.equal(full.heated, true);
  assert.equal(leatherQuote(catalogue, { tier: "factory", addons: ["front"] }).total, 2198);
});

test("XPEL estimator: partial $799, full hood and fenders $1,295, plus styling", () => {
  assert.equal(ppfQuote(catalogue, { coverage: "partial" }).total, 799);
  assert.equal(ppfQuote(catalogue, { coverage: "full" }).total, 1295);
  assert.equal(ppfQuote(catalogue, { coverage: "full", addons: ["tails", "wheels"] }).total, 1295 + 399 + 899);
  assert.equal(ppfQuote(catalogue, { coverage: "partial", addons: ["wheels"] }).total, 799 + 899);
});
