import test from "node:test";
import assert from "node:assert/strict";
import raw from "../src/assets/catalogue.json" with { type: "json" };
import { buildCatalogue } from "../src/lib/catalogue-format.js";
import { makeEstimate } from "../src/lib/estimate.js";
import { APPOINTMENT_EMAIL, APPOINTMENT_SMS, BUSINESS } from "../src/lib/contact.js";
import { leatherQuote, tintQuote } from "../src/lib/pricing.js";
import { photoMessage, prepareRequest, quoteDetails, quoteSummary } from "../src/lib/quote-details.js";

const catalogue = buildCatalogue(raw);
const estimate = makeEstimate(catalogue);
const picks = (...ids) => ids.map(id => ({ id }));
const total = lines => quoteDetails({ lines }).total;
const draft = { channel: "text", vehicle: "", name: "", phone: "", notes: "", windowNotes: "", requestAppointment: false };
const category = id => catalogue.categories.find(group => group.id === id);

test("property film can be requested without a car and never leaks a previous vehicle", () => {
  const film = estimate.restore(estimate.serialize(estimate.merge([], picks("item-15"))));
  for (const channel of ["email", "text"]) {
    for (const vehicle of ["", "2021 Toyota 4Runner"]) {
      const request = prepareRequest({ ...draft, vehicle, channel, windowNotes: "3 windows, 24×48 & 30×42" }, film, null, catalogue);
      const link = new URL(request.href);
      assert.deepEqual(request.errors, {});
      assert.equal(request.building, true);
      assert.equal(link.protocol, channel === "email" ? "mailto:" : "sms:");
      assert.equal(link.searchParams.get("body"), request.summary);
      assert.match(request.summary, /Commercial and residential film/);
      assert.match(request.summary, /3 windows, 24×48 & 30×42/);
      assert.doesNotMatch(decodeURIComponent(request.href), /Vehicle|Toyota|Estimated total|\$0/);
      if (channel === "email") assert.match(link.searchParams.get("subject"), /window film/i);
    }
  }
});

test("removing a project also removes its notes from the message without losing the draft", () => {
  const saved = { ...draft, vehicle: "2021 Toyota 4Runner", notes: "Strip old tint", windowNotes: "Three office windows" };
  const request = (...ids) => prepareRequest(saved, estimate.merge([], picks(...ids)), null, catalogue);
  const vehicle = request("item-11");
  assert.equal(vehicle.hasWindows, false);
  assert.match(vehicle.summary, /Strip old tint/);
  assert.doesNotMatch(vehicle.summary, /Three office windows/);
  const windows = request("item-15");
  assert.match(windows.summary, /Window details: Three office windows/);
  assert.doesNotMatch(windows.summary, /Strip old tint|Toyota/);
  const both = request("item-11", "item-15");
  assert.equal(both.hasWindows, true);
  assert.match(both.summary, /Notes: Strip old tint\nWindow details: Three office windows/);
});

test("mixed work still needs a vehicle and only email includes the optional callback", () => {
  const lines = estimate.merge([], picks("item-15", "item-11", "item-13"));
  const invalid = prepareRequest({ ...draft, channel: "email", phone: "123" }, lines, null, catalogue);
  assert.deepEqual(Object.keys(invalid.errors), ["vehicle", "phone"]);
  const filled = { ...draft, vehicle: "2021 Toyota 4Runner", phone: "555-010-0100" };
  const text = prepareRequest(filled, lines, null, catalogue);
  const email = prepareRequest({ ...filled, channel: "email" }, lines, null, catalogue);
  for (const request of [text, email]) {
    assert.deepEqual(request.errors, {});
    assert.match(request.summary, /Vehicle: 2021 Toyota 4Runner/);
    assert.match(request.summary, /Priced subtotal: \$628\nQuoted separately:\nCommercial and residential film/);
    assert.equal(new URL(request.href).searchParams.get("body"), request.summary);
  }
  assert.doesNotMatch(text.summary, /Phone:|555/);
  assert.match(email.summary, /Phone: 555-010-0100/);
});

test("a service photo includes only that page's work and never changes the full estimate", () => {
  const seats = category("seats-upholstery");
  const tint = category("window-tint");
  const lines = estimate.merge([], [{ id: "item-11", frontShade: "35", rearShade: "20" }, { id: "item-13" }]);
  const vehicle = "2021 Toyota 4Runner";
  const inquiry = photoMessage({ lines, vehicle, category: seats }, catalogue);
  assert.match(inquiry, /seats & upholstery/i);
  assert.match(inquiry, /4Runner/);
  assert.doesNotMatch(inquiry, /tint|visor|\$/i);
  const combined = estimate.merge(lines, picks("item-05"));
  const message = target => photoMessage({ lines: combined, vehicle, category: target }, catalogue);
  assert.match(message(seats), /Alea heated seats, front pair: \$699/);
  assert.doesNotMatch(message(seats), /tint|visor|628/i);
  assert.match(message(tint), /35%.*20%/);
  assert.match(message(tint), /Estimated total: \$628/);
  assert.doesNotMatch(message(tint), /heated seats/);
  assert.match(message(), /Estimated total: \$1,327/);
  assert.equal(total(combined), 1327);
  const windowNotes = "Three office windows";
  const property = photoMessage({ lines: estimate.merge([], picks("item-15")), vehicle, category: tint, windowNotes }, catalogue);
  assert.match(property, /Three office windows/);
  assert.doesNotMatch(property, /Vehicle:|4Runner/);
  const mixed = estimate.merge(combined, picks("item-15"));
  assert.doesNotMatch(photoMessage({ lines: mixed, vehicle, category: seats, windowNotes }, catalogue), /Three office windows/);
});

test("standalone appointment links ask Carlos to schedule a date", () => {
  const sms = new URL(APPOINTMENT_SMS), mail = new URL(APPOINTMENT_EMAIL);
  assert.equal(sms.pathname, BUSINESS.phoneE164);
  assert.equal(mail.pathname, BUSINESS.email);
  assert.equal(mail.searchParams.get("subject"), "Appointment request");
  assert.equal(sms.searchParams.get("body"), mail.searchParams.get("body"));
  assert.match(sms.searchParams.get("body"), /schedule an appointment/);
  assert.doesNotMatch(sms.searchParams.get("body"), /hours|directions|address|confirmed/i);
});

test("appointment requests are optional and never imply a confirmed booking", () => {
  const lines = estimate.merge([], picks("item-11"));
  for (const channel of ["email", "text"]) {
    const request = { ...draft, channel, vehicle: "SUV" };
    const standard = prepareRequest(request, lines, null, catalogue);
    assert.doesNotMatch(standard.summary, /hours|directions|appointment/i);
    const visit = prepareRequest({ ...request, requestAppointment: true }, lines, null, catalogue);
    assert.match(visit.summary, /schedule an appointment/);
    assert.match(visit.summary, /Estimated total: \$499/);
    assert.doesNotMatch(visit.summary, /hours|directions|address|confirmed/i);
    assert.equal(new URL(visit.href).searchParams.get("body"), visit.summary);
    if (channel === "email") assert.match(new URL(visit.href).searchParams.get("subject"), /^Appointment request: SUV$/);
  }
});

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
