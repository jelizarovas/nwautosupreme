import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { buildCatalogue } from "../src/lib/catalogue-format.js";
import { leatherQuote, ppfQuote, tintQuote, TINT_SHADES } from "../src/lib/pricing.js";

const raw = JSON.parse(await fs.readFile(path.resolve(import.meta.dirname, "../src/assets/catalogue.json"), "utf8"));
const catalogue = buildCatalogue(raw);

test("tint simulator offers five increasingly light shades for both panes", () => {
  assert.deepEqual(TINT_SHADES.map(shade => shade.vlt), [5, 15, 20, 35, 50]);
  let previous = 1;
  for (const shade of TINT_SHADES) {
    const quote = tintQuote(catalogue, { shade: shade.id });
    assert.equal(quote.front.label, `${shade.vlt}%`);
    assert.deepEqual(quote.front, quote.rear);
    assert.ok(quote.front.darkness > 0 && quote.front.darkness < previous);
    previous = quote.front.darkness;
  }
});

test("tint quotes separate front and rear choices under one vehicle service", () => {
  for (const [vehicle, item, price] of [["sedan", "item-10", 399], ["suv", "item-11", 499]]) {
    const quote = tintQuote(catalogue, { vehicle, frontShade: "35", rearShade: "15" });
    assert.equal(quote.price, price);
    assert.equal(quote.item, item);
    assert.equal(quote.service, catalogue.items.find(entry => entry.id === item).quoteLabel);
    assert.ok(quote.front.darkness < quote.rear.darkness);
    assert.equal(quote.notes, `Vehicle: ${quote.vehicle.label}. Front side windows: 35%. Rear windows: 15%. Price Book: $${price}.`);
  }
});

test("tint keeps missing and unknown preferences open for the shop", () => {
  const undecided = tintQuote(catalogue);
  assert.equal(undecided.front.darkness, 0);
  assert.equal(undecided.rear.darkness, 0);
  assert.match(undecided.notes, /Front side windows: Not sure\. Rear windows: Not sure\./);
  const partial = tintQuote(catalogue, { frontShade: "ask", rearShade: "20" });
  assert.match(partial.notes, /Front side windows: Not sure\. Rear windows: 20%\./);
  const unknown = tintQuote(catalogue, { frontShade: "50", rearShade: "invalid" });
  assert.match(unknown.notes, /Front side windows: 50%\. Rear windows: Not sure\./);
});

test("leather builder adds Alea tiers and heated seats", () => {
  assert.equal(leatherQuote(catalogue, { tier: "diamond" }).total, 2199);
  assert.equal(leatherQuote(catalogue, { tier: "factory" }).total, 1499);
  assert.equal(leatherQuote(catalogue, { tier: "oem" }).total, 1195);
  assert.equal(leatherQuote(catalogue, { tier: "factory" }).from, false);
  const full = leatherQuote(catalogue, { tier: "diamond", addons: ["front", "rear"] });
  assert.equal(full.total, 2199 + 699 + 999);
  assert.equal(full.heated, true);
  assert.equal(full.service, "Alea custom leather");
  assert.equal(leatherQuote(catalogue, { tier: "oem", addons: ["rear"] }).service, "OEM seat cover replacement");
  assert.equal(leatherQuote(catalogue, { tier: "factory", addons: ["front"] }).service, "Alea factory-match leather");
  assert.equal(leatherQuote(catalogue, { tier: "factory", addons: ["front"] }).total, 2198);
});

test("XPEL estimator: partial $799, full hood and fenders $1,295, plus styling", () => {
  assert.equal(ppfQuote(catalogue, { coverage: "partial" }).total, 799);
  assert.equal(ppfQuote(catalogue, { coverage: "full" }).total, 1295);
  assert.equal(ppfQuote(catalogue, { coverage: "full", addons: ["tails", "wheels"] }).total, 1295 + 399 + 899);
  assert.equal(ppfQuote(catalogue, { coverage: "partial", addons: ["wheels"] }).total, 799 + 899);
});
