import test from "node:test";
import assert from "node:assert/strict";
import raw from "../src/assets/catalogue.json" with { type: "json" };
import { buildCatalogue } from "../src/lib/catalogue-format.js";
import { mailWith, smsWith } from "../src/lib/contact.js";
import { leatherQuote, ppfQuote, tintQuote } from "../src/lib/pricing.js";
import { linePrice, quoteDetails, quoteForm, quoteSummary, serviceOptions, toggleOption } from "../src/lib/quote-details.js";

const catalogue = buildCatalogue(raw);
const options = catalogue.categories.flatMap(serviceOptions);
const select = (...ids) => ids.reduce((selected, id) => toggleOption(selected, options.find(option => option.id === id)), []);

function review(request) {
  const form = { ...quoteForm(request, catalogue), name: "Test", phone: "555-010-0100", vehicle: "2021 Toyota Tacoma" };
  const summary = quoteSummary(form, catalogue);
  assert.equal(new URL(smsWith(summary)).searchParams.get("body"), summary);
  assert.equal(new URL(mailWith(`Quote request: ${form.service}`, summary)).searchParams.get("body"), summary);
  return summary;
}

test("all Price Book items and XPEL options have distinct, accurately priced choices", () => {
  assert.equal(new Set(options.map(option => option.id)).size, options.length);
  for (const item of catalogue.items) {
    const lines = options.filter(option => option.item === item.id);
    assert.deepEqual(lines.map(linePrice), item.options.length ? item.options.map(option => option.price) : [item.price.label]);
  }
});

test("empty and generic requests have no leftover choices or estimate", () => {
  const form = quoteForm({}, catalogue);
  assert.deepEqual(form.lines, []);
  assert.equal(form.total, null);
  assert.equal(form.service, "");
  assert.match(review({}), /Service: Not sure yet$/);
  assert.match(review({ service: "item-05" }), /Service: Alea heated seats\nPrice book: \$699$/);
  assert.match(review({ service: "Custom stitching", notes: "Black & blue + gray\nCall first" }), /Service: Custom stitching\nNotes: Black & blue \+ gray\nCall first$/);
});

test("service cards swap only competing options and allow independent heat and styling", () => {
  assert.equal(quoteDetails({ lines: select("item-05") }).total, 699);
  assert.deepEqual(select("item-05", "item-05"), []);
  const lines = select("item-01", "item-05", "item-02", "item-10", "item-11", "item-16-0", "item-18", "item-16-1");
  assert.deepEqual(lines.map(line => line.price), [699, 1499, 499, 899, 1295]);
  const summary = review({ service: "Selected services", lines });
  assert.match(summary, /Full window tint, SUV: \$499/);
  assert.match(summary, /Estimated total: From \$4,891/);
  assert.doesNotMatch(summary, /sedan|Partial front|diamond stitch|Price book:/);
});

test("configured leather carries the tier, optional heat and estimate once", () => {
  const diamond = leatherQuote(catalogue, { tier: "diamond", addons: ["front"] });
  const summary = review({ ...diamond, notes: `${diamond.notes}\nBlue thread` });
  assert.match(summary, /Custom diamond stitch: From \$2,199\nFront heated seats: \$699\nEstimated total: From \$2,898\nNotes: Blue thread$/);
  assert.equal(summary.match(/\$699/g).length, 1);
  assert.doesNotMatch(summary, /Price book:|Estimate:/);
  const factory = leatherQuote(catalogue, { tier: "factory", addons: ["front"] });
  assert.match(review(factory), /Estimated total: \$2,198$/);
});

test("full XPEL and styling never use the partial-front price or repeat the generated notes", () => {
  const summary = review(ppfQuote(catalogue, { coverage: "full", addons: ["tails", "wheels"] }));
  assert.match(summary, /Full hood & fenders: From \$1,295\nSmoked tail lights: From \$399\nGloss black wheel paint: \$899\nEstimated total: From \$2,593$/);
  assert.doesNotMatch(summary, /\$799|Notes:/);
});

test("custom items remain separate and never imply a zero price or a complete total", () => {
  const custom = select("item-15", "item-22");
  const summary = review({ lines: custom, total: 0, from: true });
  assert.match(summary, /Quoted separately:\nCommercial and residential film: Custom quote\nTruck and car accessories: Custom quote$/);
  assert.doesNotMatch(summary, /\$|total|From/);
  const mixed = review({ lines: [...custom, ...select("item-10")] });
  assert.match(mixed, /Full window tint, sedan: \$399\nPriced subtotal: \$399\nQuoted separately:/);
  assert.doesNotMatch(mixed, /Estimated total|\$0/);
});

test("tint retains both shade notes without repeating the generic price", () => {
  const quote = tintQuote(catalogue, { vehicle: "suv", frontShade: "35", rearShade: "20" });
  const summary = review({ service: quote.service, notes: quote.notes });
  assert.match(summary, /Full window tint, SUV\nPrice book: \$499\nNotes: Vehicle: SUV\. Front side windows: 35%\. Rear windows: 20%\.$/);
});
