import assert from "node:assert/strict";
import test from "node:test";
import raw from "../src/assets/catalogue.json" with { type: "json" };
import { exportCatalogue } from "../scripts/venpro-catalogue.mjs";
import { buildCatalogue } from "../src/lib/catalogue-format.js";
import { makeEstimate } from "../src/lib/estimate.js";
import { resolveRequestId } from "../src/lib/quote-request.js";
import { linkBook, websiteEnabled, websitePayload } from "../src/lib/venpro.js";

const { services } = exportCatalogue();
const published = services.map((row, i) => ({ ...row, id: "service_" + i, version: "v" + i }));

test("VenPro export preserves all selectable services and the Price Book's partial XPEL amount", () => {
  const lines = makeEstimate(buildCatalogue(raw)).options;
  assert.equal(services.length, 23);
  assert.deepEqual(services.map(row => row.code), lines.map(line => line.id));
  assert.equal(services.find(row => row.code === "item-16-0").price, 799);
  assert.equal(services.find(row => row.code === "item-16-1").price, 1295);
  assert.equal(services.find(row => row.code === "item-15").kind, "quote");
  assert.deepEqual(makeEstimate(buildCatalogue(linkBook(raw, published).book)).options, lines);
  assert.equal(websiteEnabled(), false);
});

test("the whole shop links by stable code, including prices in cents and alternate coverage", () => {
  const updated = published.map(row => row.price == null ? row : { ...row, price: row.price + 1.25 });
  const { book } = linkBook(raw, updated.toReversed());
  const { options } = makeEstimate(buildCatalogue(book));
  for (const row of updated) assert.equal(options.find(line => line.id === row.code).price, row.price);
  assert.equal(raw.items.find(item => item.id === "item-10").price.amount, 399);
  for (const bad of [
    published.slice(1), [...published, published[0]],
    [{ ...published[0], kind: "fixed" }, ...published.slice(1)],
    [{ ...published[0], version: "" }, ...published.slice(1)],
    [{ ...published[0], price: 0 }, ...published.slice(1)],
  ]) assert.throws(() => linkBook(raw, bad));
});

test("request carries server IDs, versions and shade choices without prices or client tenant IDs", () => {
  const { book, records } = linkBook(raw, published);
  const estimate = makeEstimate(buildCatalogue(book));
  const lines = estimate.merge([], [{ id: "item-10", frontShade: "35", rearShade: "ask" }]);
  const draft = { vehicle: " Example sedan ", notes: "Test", windowNotes: "unrelated", requestAppointment: true };
  const input = { lines, draft, contact: { preferred: "email", email: "demo@example.test" }, photos: [] };
  const key = resolveRequestId(null, input);
  const payload = websitePayload({ ...input, requestId: key.requestId }, records);
  assert.equal(payload.vehicle, "Example sedan");
  assert.equal(payload.windowNotes, "");
  assert.equal(payload.requestAppointment, true);
  assert.equal(payload.organizationId, undefined);
  const row = records.get("item-10");
  assert.deepEqual(payload.services, [{ id: row.id, version: row.version, options: "Front sides 35%, rear Not sure" }]);
  assert.throws(() => websitePayload({ ...input, lines: [{ ...lines[0], price: 1 }] }, records));
  assert.equal(resolveRequestId(key, input).requestId, key.requestId);
  assert.notEqual(resolveRequestId(key, { ...input, lines: [{ ...lines[0], rearShade: "5" }] }).requestId, key.requestId);
});

test("building film omits unrelated automotive details", () => {
  const { book, records } = linkBook(raw, published);
  const lines = makeEstimate(buildCatalogue(book)).merge([], [{ id: "item-15" }]);
  const payload = websitePayload({ lines, draft: { vehicle: "Private", notes: "Private", windowNotes: "4 windows" } }, records);
  assert.equal(payload.windowNotes, "4 windows");
  assert.equal(payload.vehicle, "");
  assert.equal(payload.notes, "");
});
