import test from "node:test";
import assert from "node:assert/strict";
import raw from "../src/assets/catalogue.json" with { type: "json" };
import { buildCatalogue } from "../src/lib/catalogue-format.js";
import { emptyDraft, prepareRequest, serviceOptions, toggleOption } from "../src/lib/quote-details.js";
import {
  DEFAULT_SUBMIT_ERROR,
  isValidEmail,
  isValidPhone,
  normalizeContact,
  onlineReviewRows,
  prepareFallbackLinks,
  safeErrorMessage,
  validateOnlineRequest,
} from "../src/lib/quote-request.js";

const catalogue = buildCatalogue(raw);
const options = catalogue.categories.flatMap(serviceOptions);
const select = (...ids) => ids.reduce((selected, id) => toggleOption(selected, options.find(option => option.id === id)), []);

test("mobile copy-paste phone and email formats normalize cleanly without false errors", () => {
  const pasted = normalizeContact({
    name: "  Alex  ",
    phone: "\u202a+1\u00a0(425)\u2011555\u20130199\u202c",
    email: "\u200e alex@sub.example.co.uk ",
    preferred: "phone",
  });
  assert.equal(pasted.phone, "+1 (425)-555-0199");
  assert.equal(pasted.email, "alex@sub.example.co.uk");
  assert.equal(isValidPhone(pasted.phone), true);
  assert.equal(isValidEmail(pasted.email), true);

  const online = validateOnlineRequest({
    draft: { ...emptyDraft, vehicle: "2022 Subaru Outback", phone: "\u202a(425) 555\u20110199\u202c", email: "\u200ealex@example.com" },
    lines: select("item-10"),
  });
  assert.deepEqual(online.errors, {});
  assert.equal(online.contact.phone, "(425) 555-0199");
  assert.equal(online.contact.email, "alex@example.com");

  const emailMode = prepareRequest(
    { ...emptyDraft, channel: "email", vehicle: "2022 Subaru Outback", phone: "\u202a425\u2013555\u20130199\u202c" },
    select("item-10"),
    null,
    catalogue,
  );
  assert.deepEqual(emailMode.errors, {});
  assert.match(emailMode.summary, /Phone: 425-555-0199/);
});

test("phone and email validators reject malformed edge cases across online and email channels", () => {
  assert.equal(isValidPhone("425+555+0199"), false);
  assert.equal(isValidPhone("425-555 ext 1234"), false);
  assert.equal(isValidPhone("1234567890123456"), false);

  for (const bad of [
    "alex@example.com.",
    ".alex@example.com",
    "alex.@example.com",
    "alex@-example.com",
    "alex@example-.com",
    "alex@example.123",
    "alex\u0007@example.com",
    "alex @example.com",
    `${"a".repeat(65)}@example.com`,
  ]) {
    assert.equal(isValidEmail(bad), false, `expected invalid email: ${bad}`);
  }
  assert.equal(isValidEmail("a@x.io"), true);

  const emailBadPhone = prepareRequest(
    { ...emptyDraft, channel: "email", vehicle: "2021 Toyota Tacoma", phone: "425-555 ext 1234" },
    select("item-10"),
    null,
    catalogue,
  );
  assert.match(emailBadPhone.errors.phone, /10-digit/);

  const emailLettersPhone = prepareRequest(
    { ...emptyDraft, channel: "email", vehicle: "2021 Toyota Tacoma", phone: "call 4255550199" },
    select("item-10"),
    null,
    catalogue,
  );
  assert.match(emailLettersPhone.errors.phone, /digits only/i);
});

test("field error guidance distinguishes missing, short, oversized, invalid-character, and mixed-project cases", () => {
  const shortPhone = validateOnlineRequest({
    draft: { ...emptyDraft, vehicle: "2021 Tacoma", phone: "555-0199" },
    lines: select("item-10"),
  });
  assert.match(shortPhone.errors.phone, /area code/i);

  const longPhone = validateOnlineRequest({
    draft: { ...emptyDraft, vehicle: "2021 Tacoma", phone: "1234567890123456" },
    lines: select("item-10"),
  });
  assert.match(longPhone.errors.phone, /too long/i);

  const spacedEmail = validateOnlineRequest({
    draft: { ...emptyDraft, vehicle: "2021 Tacoma", email: "alex @example.com", preferredReply: "email" },
    lines: select("item-10"),
  });
  assert.match(spacedEmail.errors.email, /spaces/i);

  const mixedMissingVehicle = validateOnlineRequest({
    draft: { ...emptyDraft, vehicle: "", phone: "(425) 555-0199" },
    lines: select("item-15", "item-10"),
  });
  assert.match(mixedMissingVehicle.errors.vehicle, /year, make and model/i);
  assert.match(mixedMissingVehicle.errors.vehicle, /car work/i);

  // Trailing whitespace at the character boundary does not cause false length errors.
  const exactWithNewline = validateOnlineRequest({
    draft: { ...emptyDraft, vehicle: "2021 Tacoma", phone: "(425) 555-0199", notes: `${"a".repeat(1500)}\n` },
    lines: select("item-10"),
  });
  assert.deepEqual(exactWithNewline.errors, {});
});

test("review rows lead with services and project details before contact details, and fallback subjects stay clean", () => {
  const lines = select("item-18");
  const review = onlineReviewRows({
    lines,
    draft: { ...emptyDraft, vehicle: "2021 Toyota Tacoma", phone: "(425) 555-0199", notes: "Gloss black" },
    photoCount: 1,
  });
  const labels = review.rows.map(row => row.label);
  assert.deepEqual(labels, [
    "Service",
    "Estimated total",
    "Vehicle",
    "Project details",
    "Photos",
    "Appointment",
    "Preferred reply",
    "Phone",
  ]);

  // Blank vehicle in email or fallback mode still yields a clean subject line.
  const emailNoVehicle = prepareRequest({ ...emptyDraft, channel: "email", vehicle: "" }, lines, null, catalogue);
  assert.equal(new URL(emailNoVehicle.href).searchParams.get("subject"), "Quote request: Wheel paint");
  const fallbackNoVehicle = prepareFallbackLinks({ lines, draft: emptyDraft, catalogue });
  assert.equal(new URL(fallbackNoVehicle.mailHref).searchParams.get("subject"), "Quote request: Wheel paint");
});

test("safeErrorMessage hides raw browser or fetch exceptions while keeping clean messages", () => {
  assert.equal(safeErrorMessage(new TypeError("Failed to fetch")), DEFAULT_SUBMIT_ERROR);
  assert.equal(safeErrorMessage(new Error("DOMException: QuotaExceededError")), DEFAULT_SUBMIT_ERROR);
  assert.equal(safeErrorMessage(new Error("Check your contact details.\u0000")), "Check your contact details.");
  assert.equal(safeErrorMessage(new Error("Check\u0000your\u0007details.")), "Check your details.");
});
