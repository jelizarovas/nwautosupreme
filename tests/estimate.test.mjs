import test from "node:test";
import assert from "node:assert/strict";
import raw from "../src/assets/catalogue.json" with { type: "json" };
import { buildCatalogue } from "../src/lib/catalogue-format.js";
import { makeEstimate } from "../src/lib/estimate.js";
import { leatherQuote, tintQuote } from "../src/lib/pricing.js";
import { quoteDetails, quoteSummary } from "../src/lib/quote-details.js";

const catalogue = buildCatalogue(raw);
const estimate = makeEstimate(catalogue);
const picks = (...ids) => ids.map(id => ({ id }));
const total = lines => quoteDetails({ lines }).total;

test("price book, services and configurators share the same choices and prices", () => {
  for (const item of catalogue.items) {
    const lines = estimate.options.filter(line => line.item === item.id);
    assert.equal(lines.length, item.options.length || 1);
    for (const line of lines) {
      assert.equal(line.category, item.category);
      assert.deepEqual(estimate.restore(estimate.serialize([line])), [line]);
    }
  }
  assert.match(estimate.options.find(line => line.id === "item-08").label, /Golf cart, motorcycle and jet ski/);
  const remote = estimate.merge([], picks("item-21"));
  assert.equal(total(remote), 699);
  assert.match(remote[0].label, /remote start/);
});

test("SUV tint and visor strip survive navigation, mixed-shade changes and duplicate requests", () => {
  const original = estimate.merge([], picks("item-11", "item-13"));
  assert.equal(total(original), 628);
  const tint = tintQuote(catalogue, { vehicle: "suv", frontShade: "35", rearShade: "20" });
  const updated = estimate.merge(original, [{ id: tint.item, frontShade: tint.front.id, rearShade: tint.rear.id }]);
  const restored = estimate.restore(estimate.serialize(updated));
  const repeated = estimate.merge(restored, picks("item-11", "item-13"));
  assert.equal(total(repeated), 628);
  assert.equal(repeated.length, 2);
  assert.match(repeated[0].label, /SUV .*35%.*20%/);
  const differentVehicle = estimate.merge(repeated, picks("item-10"));
  assert.equal(total(differentVehicle), 528);
  assert.doesNotMatch(differentVehicle[0].label, /SUV|35%/);
});

test("a heat-only build replaces the seat package and keeps unrelated work", () => {
  const initial = leatherQuote(catalogue);
  assert.equal(initial.total, 1499);
  assert.equal(initial.heated, false);
  const heat = leatherQuote(catalogue, { tier: "existing", addons: ["front"] });
  assert.equal(heat.total, 699);
  assert.equal(heat.tier, null);
  assert.deepEqual(leatherQuote(catalogue, { tier: "existing" }).lines, []);
  const combined = estimate.merge([], picks("item-11", "item-13", "item-01", "item-06", "item-21"));
  const updated = estimate.merge(combined, heat.lines.map(line => ({ id: line.item })), ["item-01", "item-02", "item-03", "item-05", "item-06"]);
  assert.equal(total(updated), 2026);
  const summary = quoteSummary({ lines: updated, vehicle: "2021 Toyota 4Runner" }, catalogue);
  assert.match(summary, /front pair: \$699/);
  assert.match(summary, /Estimated total: \$2,026/);
  assert.doesNotMatch(summary, /Name:|Phone:|diamond|rear pair/);
});

test("changing XPEL coverage keeps wheels and custom items separate", () => {
  const partial = estimate.merge([], picks("item-16-0", "item-18", "item-22"));
  assert.equal(total(partial), 799 + 899);
  const full = estimate.merge(partial, picks("item-16-1"));
  assert.equal(total(full), 1295 + 899);
  const summary = quoteSummary({ lines: full, vehicle: "Pickup" }, catalogue);
  assert.match(summary, /Priced subtotal: From \$2,194\nQuoted separately:/);
  assert.doesNotMatch(summary, /Partial|\$799/);
});

test("tab storage cannot override pricing or persist personal details, invalid ids or invalid shades", () => {
  for (const value of [null, "", "{", "{}", "[null, 4, false]", '[{"id":"retired"}]']) {
    assert.deepEqual(estimate.restore(value), []);
  }
  const tampered = { id: "item-11", label: "wrong", price: 0, frontShade: "invalid", rearShade: "20", name: "Test", phone: "5550100100", vehicle: "SUV", notes: "Private" };
  const restored = estimate.restore(JSON.stringify([tampered, tampered]));
  assert.equal(total(restored), 499);
  assert.match(restored[0].label, /Not sure.*20%/);
  assert.deepEqual(JSON.parse(estimate.serialize(restored)), [{ id: "item-11", frontShade: "ask", rearShade: "20" }]);
});
