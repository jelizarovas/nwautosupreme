import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import raw from "../src/assets/catalogue.json" with { type: "json" };
import { exportCatalogue } from "../scripts/venpro-catalogue.mjs";
import { buildCatalogue } from "../src/lib/catalogue-format.js";
import { makeEstimate } from "../src/lib/estimate.js";
import {
  blankRequest, emptyDraft, inquiryCategory, inquiryLine, isInquiry, notesLimit, prepareRequest,
  quoteDetails, requestLead, requestReducer, serviceOffer,
} from "../src/lib/quote-details.js";
import {
  onlineReviewRows, prepareFallbackLinks, requestFingerprint, resolveRequestId, retryKey, validateOnlineRequest,
} from "../src/lib/quote-request.js";
import { linkBook, websitePayload } from "../src/lib/venpro.js";

const root = path.resolve(import.meta.dirname, "..");
const source = file => fs.readFile(path.join(root, file), "utf8");
const { services } = exportCatalogue();
const { book, records } = linkBook(raw, services.map((row, i) => ({ ...row, id: "service_" + i, version: "v" + i })));
const catalogue = buildCatalogue(book);
const estimate = makeEstimate(catalogue);
const category = id => catalogue.categories.find(group => group.id === id);
const pick = (...ids) => estimate.merge([], ids.map(id => ({ id })));
const asking = (...ids) => ids.map(id => inquiryLine(category(id)));
const serverIds = (...ids) => ids.map(id => records.get(id).id);

const seats = category("seats-upholstery");
const tops = category("convertible-tops");
const tint = pick("item-11", "item-13");
const person = { ...emptyDraft, vehicle: "2021 Toyota Tacoma", phone: "(425) 555-0199" };
const photo = { id: "photo-1", name: "seat.jpg", base64: "AAAA" };

// The provider keeps the whole request in this reducer. Replay what a customer did.
const after = (...actions) => actions.reduce(requestReducer, blankRequest());
const choose = update => ({ type: "services", update });
const ask = id => ({ type: "ask", category: id });
const rowsOf = input => Object.fromEntries(onlineReviewRows(input).rows.map(row => [row.label, row.value]));

test("the example estimate is the $628 tint from the audit", () => {
  assert.equal(quoteDetails({ lines: tint }).total, 628);
  assert.equal(quoteDetails({ lines: tint }).totalLabel, "Estimated total");
});

test("Clear all empties services, questions, contact details, reply choice and photos together", () => {
  const built = after(
    choose(tint),
    ask(seats.id),
    { type: "draft", update: draft => ({
      ...draft, channel: "email", vehicle: "2021 Toyota Tacoma", name: "Test", phone: "(425) 555-0199",
      email: "old.visitor@example.com", preferredReply: "email", notes: "Blue thread", windowNotes: "3 windows",
      requestAppointment: true,
    }) },
    { type: "photos", update: [photo] },
  );
  assert.equal(built.picks.length, 2);
  assert.deepEqual(built.asked, [seats.id]);
  assert.deepEqual(built.photos, [photo]);

  const cleared = requestReducer(built, { type: "clear" });
  assert.deepEqual(cleared, { picks: [], asked: [], draft: emptyDraft, photos: [], cleared: 1 });
  assert.deepEqual(emptyDraft, {
    channel: "text", vehicle: "", name: "", phone: "", email: "", preferredReply: "phone",
    notes: "", windowNotes: "", requestAppointment: false,
  });

  // The audit's failure: wheel paint chosen after "Clear all" went out with the earlier email and photo.
  const next = requestReducer(cleared, choose(pick("item-18")));
  const request = validateOnlineRequest({ draft: { ...next.draft, vehicle: "2019 Honda Civic" }, lines: next.picks });
  assert.deepEqual(request.contact, { name: "", phone: "", email: "", preferred: "phone" });
  assert.match(request.errors.phone, /10-digit/, "the reply choice is back to phone, so a number is required again");
  assert.deepEqual(next.photos, []);
  const payload = websitePayload({
    requestId: "request-1", lines: next.picks, draft: next.draft, contact: request.contact,
    photos: next.photos.map(item => item.base64),
  }, records);
  assert.deepEqual(payload.services.map(service => service.id), serverIds("item-18"));
  assert.deepEqual(payload.photos, []);
  assert.doesNotMatch(JSON.stringify(payload), /old\.visitor|Blue thread|Tacoma/);
  assert.equal(requestReducer(next, { type: "clear" }).cleared, 2);
});

test("only Clear all drops a draft: every other step keeps details and photos", () => {
  const built = after(
    choose(tint),
    { type: "draft", update: { ...person, email: "demo@example.test", preferredReply: "email" } },
    { type: "photos", update: [photo] },
  );
  const steps = [
    choose(lines => estimate.merge(lines, [{ id: "item-18" }])),
    ask("electronics"),
    { type: "unask", category: "electronics" },
    choose(lines => lines.filter(line => line.id !== "item-13")),
    { type: "close" },
  ];
  const later = steps.reduce(requestReducer, built);
  assert.equal(later.draft, built.draft);
  assert.equal(later.photos, built.photos);
  assert.equal(later.cleared, 0);
  assert.deepEqual(later.picks.map(line => line.id), ["item-11", "item-18"]);
  assert.equal(requestReducer(built, { type: "close" }), built, "closing the form is not a request action at all");
});

test("both Clear all controls reach the one owner of the request", async () => {
  const [provider, dialog, cards] = await Promise.all([
    source("src/lib/quote.jsx"), source("src/components/QuoteDialog.jsx"), source("src/components/ServiceCards.jsx"),
  ]);
  assert.match(provider, /React\.useReducer\(requestReducer,/);
  assert.match(provider, /function clear\(\) \{\s*clears\.current \+= 1;\s*dispatch\(\{ type: "clear" \}\);\s*\}/);
  assert.doesNotMatch(provider, /store\([^)]*\b(draft|photos)\b/, "personal details and photos stay in memory");

  // The form holds no copy of the request that a clear from the page could miss.
  assert.match(dialog, /photos, setPhotos, clearCount, clearMark,\s*\} = useQuote\(\);/);
  assert.doesNotMatch(dialog, /\[(emailAddress|preferredReply|photos|draft|lines), \w+\] = React\.useState/);
  assert.match(dialog, /const reset = \(\) => \{\s*if \(submittingRef\.current\) return;\s*clear\(\);/);
  assert.match(dialog, /onClick=\{reset\}>\s*Clear all\s*<\/button>/);
  assert.match(dialog, /value=\{draft\.email\}/);
  assert.match(dialog, /value=\{draft\.preferredReply\}/);
  // Photo work and the retry ID are tied to the request they were started for.
  assert.match(dialog, /clearMark\(\) !== mark\) return;/);
  assert.match(dialog, /resolveRequestId\(retryKey\(requestKeyRef\.current, mark\), payload\)/);

  assert.match(cards, /function clearAll\(event\) \{\s*clear\(\);/);
  assert.match(cards, /onClick=\{clearAll\}>Clear all<\/button>/);
  assert.match(cards, /role="status">\{cleared \? "Estimate cleared\." : ""\}/);
});

test("a retry keeps its ID only for the same request and never across a clear", () => {
  const input = { lines: tint.map(line => ({ ...line, version: "v1" })), draft: person, contact: {}, photos: ["AAAA"] };
  const first = { mark: 0, ...resolveRequestId(null, input) };
  assert.equal(resolveRequestId(retryKey(first, 0), input).requestId, first.requestId);
  assert.equal(retryKey(first, 1), null);
  assert.notEqual(resolveRequestId(retryKey(first, 1), input).requestId, first.requestId);
  assert.equal(retryKey(null, 0), null);

  // Anything the customer changes is a different request, including a question, the email or the reply choice.
  const changed = [
    { ...input, lines: [...input.lines, ...asking(seats.id)] },
    { ...input, draft: { ...person, email: "demo@example.test" } },
    { ...input, draft: { ...person, email: "demo@example.test", preferredReply: "email" } },
    { ...input, photos: [] },
  ];
  const prints = new Set([requestFingerprint(input), ...changed.map(requestFingerprint)]);
  assert.equal(prints.size, changed.length + 1);
  for (const other of changed) assert.equal(resolveRequestId(first, other).reused, false);
});

test("a service page's work is offered, never added, and only when the estimate does not cover it", () => {
  const { options } = estimate;
  assert.equal(serviceOffer({ category: seats, lines: [], options }), null, "nothing started: the page is simply the topic");
  assert.equal(serviceOffer({ lines: tint, options }), null, "opened from the header or the home page");
  assert.equal(serviceOffer({ category: category("window-tint"), lines: tint, options }), null, "already on the estimate");

  const several = serviceOffer({ category: seats, lines: tint, options });
  assert.equal(several.category, seats);
  assert.equal(several.option, null, "eight seat services: ask Carlos or choose one, never guess");

  const single = serviceOffer({ category: tops, lines: tint, options });
  assert.equal(single.option.id, "item-09");
  assert.equal(single.option.price, 3499);

  assert.equal(serviceOffer({ category: seats, lines: tint, options, declined: seats.id }), null, "answered no");
  assert.equal(serviceOffer({ category: tops, lines: tint, options, declined: seats.id }).option.id, "item-09");
  assert.equal(serviceOffer({ category: seats, lines: [...tint, ...asking(seats.id)], options }), null, "already asked");
  assert.equal(serviceOffer({ category: seats, lines: pick("item-11", "item-05"), options }), null, "already chosen");
  assert.equal(serviceOffer({ category: seats, lines: asking("electronics"), options }).option, null, "a question alone is a started request");

  assert.deepEqual(tint, pick("item-11", "item-13"), "offering changes nothing");
});

test("the bottom Get a quote opens the offer instead of adding the page's service", async () => {
  const [provider, blocks, dialog] = await Promise.all([
    source("src/lib/quote.jsx"), source("src/components/Blocks.jsx"), source("src/components/QuoteDialog.jsx"),
  ]);
  assert.match(provider, /const started = lines\.length > 0 \|\| inquiryLines\.length > 0;/);
  assert.match(provider, /offerRequest: \(\) => open\(!started\),/);
  assert.match(provider, /startRequest: \(\) => open\(lines\.length > 0 \|\| !started\),/);
  assert.match(blocks, /const \{ offerRequest, photoLink, building \} = useServiceRequest\(category\);/);
  assert.match(blocks, /offerRequest\(\);/);
  assert.doesNotMatch(blocks, /startRequest/);

  // Accepting is the only place the form adds or asks on the customer's behalf.
  assert.match(dialog, /const acceptOffer = \(\) => \{\s*if \(!offer \|\| submittingRef\.current\) return;\s*if \(offer\.option\) add\(\[\{ id: offer\.option\.id \}\]\);\s*else ask\(offer\.category\.id\);/);
  assert.equal(dialog.match(/\bask\(/g).length, 1);
  assert.match(dialog, /label=\{offer\.option \? "Yes, add it" : "Yes, ask Carlos"\}/);
  assert.match(dialog, /label="No, keep my estimate"/);
  // Sending, copying and the text or email apps all wait for an answer, and the form says why.
  assert.match(dialog, /const validate = \(\) => \{\s*if \(offer\) \{\s*setOfferPrompt\(true\);\s*setNotice\(OFFER_PROMPT\);\s*form\.current\?\.querySelector\("\.quote-offer"\)\?\.focus\(\);\s*return false;/);
  assert.match(dialog, /\{offerPrompt && <p className="quote-offer-prompt">\{OFFER_PROMPT\}<\/p>\}/);
  // The offer comes after the contact bar in the form, so it has to be looked for first.
  assert.match(dialog, /initialFocus: surface => \(surface\.querySelector\("\.quote-offer"\) \|\| surface\.querySelector\("\.request-channel"\) \|\| surface\)\.focus\(\)/);
});

test("asking about a category keeps the estimate and gives way to a chosen service", () => {
  const asked = after(choose(tint), ask(seats.id));
  assert.deepEqual(asked.picks, tint);
  assert.deepEqual(asked.asked, [seats.id]);
  assert.equal(requestReducer(asked, ask(seats.id)), asked, "asked once");
  assert.equal(requestReducer(asked, ask("window-tint")), asked, "tint is already chosen");

  const chosen = requestReducer(asked, choose(lines => estimate.merge(lines, [{ id: "item-05" }])));
  assert.deepEqual(chosen.asked, [], "a chosen seat service replaces the general question");
  assert.equal(quoteDetails({ lines: chosen.picks }).total, 1327);
  assert.equal(requestReducer(chosen, ask(seats.id)), chosen);

  const removed = requestReducer(asked, { type: "unask", category: inquiryCategory(inquiryLine(seats).id) });
  assert.deepEqual(removed.asked, []);
  assert.deepEqual(removed.picks, tint);
  assert.equal(inquiryCategory("item-05"), null);
  assert.equal(isInquiry(inquiryLine(seats)), true);
  assert.equal(tint.some(isInquiry), false);
});

test("tint plus a seats question: every summary keeps the $628 and never prices the seats", () => {
  const lines = [...tint, ...asking(seats.id)];
  const details = quoteDetails({ lines });
  assert.equal(details.total, 628);
  assert.equal(details.totalLabel, "Priced subtotal");
  assert.deepEqual(details.custom.map(line => [line.label, line.price]), [["Seats & upholstery", null]]);

  const listed = /Full window tint, SUV: \$499\nWindshield sun visor strip: \$129\nPriced subtotal: \$628\nQuoted separately:\nSeats & upholstery: Custom quote/;
  for (const channel of ["text", "email"]) {
    const request = prepareRequest({ ...person, channel }, lines, seats, catalogue);
    assert.deepEqual(request.errors, {});
    assert.match(request.summary, listed);
    assert.doesNotMatch(request.summary, /Estimated total|\$0|Service:/);
    assert.equal(new URL(request.href).searchParams.get("body"), request.summary);
  }

  const online = validateOnlineRequest({ draft: person, lines });
  assert.deepEqual(online.errors, {});
  assert.equal(online.building, false);
  const review = rowsOf({ lines, draft: person, category: seats, contact: online.contact, photoCount: 1 });
  assert.equal(review.Services, "Full window tint, SUV: $499\nWindshield sun visor strip: $129\nSeats & upholstery: Custom quote");
  assert.equal(review["Priced subtotal"], "$628");
  assert.equal(review.Photos, "1 photo attached");

  const fallback = prepareFallbackLinks({ lines, draft: person, category: seats, catalogue, contact: online.contact, photoCount: 1 });
  assert.match(fallback.summary, listed);
  assert.match(fallback.summary, /Preferred reply: Phone\nPhotos ready to attach: 1$/);
  for (const href of [fallback.smsHref, fallback.mailHref]) assert.equal(new URL(href).searchParams.get("body"), fallback.summary);

  const payload = websitePayload({
    requestId: "request-2", lines, draft: { ...person, notes: " Black leather, two rows " }, category: seats,
    contact: online.contact, photos: ["AAAA"],
  }, records);
  assert.deepEqual(payload.services.map(service => service.id), serverIds("item-11", "item-13"));
  assert.equal(payload.notes, "Also asking about: Seats & upholstery\nBlack leather, two rows");
  assert.equal(payload.vehicle, "2021 Toyota Tacoma");
  assert.deepEqual(payload.photos, ["AAAA"]);
});

test("keeping just the tint never mentions the page the form was opened from", () => {
  // After "No, keep my estimate" the form drops the page as a topic. With services chosen it is unused either way.
  for (const topic of [undefined, seats]) {
    for (const channel of ["text", "email"]) {
      const { summary } = prepareRequest({ ...person, channel }, tint, topic, catalogue);
      assert.match(summary, /Estimated total: \$628/);
      assert.doesNotMatch(summary, /Seats|upholstery|Quoted separately|Custom quote/);
    }
    const online = validateOnlineRequest({ draft: person, lines: tint });
    const review = rowsOf({ lines: tint, draft: person, category: topic, contact: online.contact });
    assert.equal(review.Services, "Full window tint, SUV: $499\nWindshield sun visor strip: $129");
    assert.equal(review["Estimated total"], "$628");
    const fallback = prepareFallbackLinks({ lines: tint, draft: person, category: topic, catalogue, contact: online.contact });
    assert.doesNotMatch(fallback.summary, /Seats|upholstery|Custom quote/);
    const payload = websitePayload({ requestId: "request-3", lines: tint, draft: person, category: topic, contact: online.contact, photos: [] }, records);
    assert.equal(payload.notes, "");
    assert.deepEqual(payload.services.map(service => service.id), serverIds("item-11", "item-13"));
  }

  // Declined, then the tint removed as well: nothing is left to name, so nothing is.
  const empty = prepareRequest(person, [], undefined, catalogue);
  assert.match(empty.summary, /Service: Not sure yet/);
  assert.equal(websitePayload({ lines: [], draft: person, contact: {}, photos: [] }, records).notes, "General quote request");
  assert.equal(rowsOf({ lines: [], draft: person }).Service, "Not sure yet");
});

test("a question on its own is still a request about that category, with a vehicle and no price", () => {
  const lines = asking(seats.id);
  assert.equal(quoteDetails({ lines }).total, null);
  const request = prepareRequest(person, lines, undefined, catalogue);
  assert.deepEqual(request.errors, {});
  assert.match(request.summary, /Vehicle: 2021 Toyota Tacoma\nQuoted separately:\nSeats & upholstery: Custom quote$/);
  assert.doesNotMatch(request.summary, /\$|total|Not sure yet/);
  assert.match(prepareRequest({ ...person, vehicle: "" }, lines, undefined, catalogue).errors.vehicle, /year, make and model/);

  const online = validateOnlineRequest({ draft: { ...person, vehicle: "" }, lines });
  assert.equal(online.building, false);
  assert.match(online.errors.vehicle, /year, make and model/);
  const review = rowsOf({ lines, draft: person });
  assert.equal(review.Service, "Seats & upholstery: Custom quote");
  assert.equal(review["Priced subtotal"], undefined);
  assert.equal(review["Estimated total"], undefined);

  const payload = websitePayload({ requestId: "request-4", lines, draft: { ...person, notes: "Torn bolster" }, contact: {}, photos: [] }, records);
  assert.deepEqual(payload.services, []);
  assert.equal(payload.notes, "Seats & upholstery\nTorn bolster");
  assert.equal(requestLead(asking(seats.id, "electronics")), "Seats & upholstery, Electronics");
});

test("an empty request opened from a service page is about that page", () => {
  assert.equal(requestLead([], seats), "Seats & upholstery");
  assert.equal(requestLead([]), "General quote request");
  assert.equal(requestLead(tint, seats), "", "chosen services speak for themselves");
  assert.match(prepareRequest(person, [], seats, catalogue).summary, /Service: Seats & upholstery$/);
  assert.equal(rowsOf({ lines: [], draft: person, category: seats }).Service, "Seats & upholstery");
  const payload = websitePayload({ lines: [], draft: { ...person, notes: "Two rows" }, category: seats, contact: {}, photos: [] }, records);
  assert.deepEqual(payload.services, []);
  assert.equal(payload.notes, "Seats & upholstery\nTwo rows");
});

test("property film alone needs no vehicle, and a car question beside it does", () => {
  const film = pick("item-15");
  const draft = { ...person, notes: "Leather for a Tacoma", windowNotes: "4 office windows" };

  const alone = validateOnlineRequest({ draft: { ...draft, vehicle: "" }, lines: film });
  assert.equal(alone.building, true);
  assert.deepEqual(alone.errors, {});
  const property = websitePayload({ requestId: "request-5", lines: film, draft, contact: alone.contact, photos: [] }, records);
  assert.deepEqual([property.vehicle, property.notes, property.windowNotes], ["", "", "4 office windows"]);
  assert.deepEqual(property.services.map(service => service.id), serverIds("item-15"));
  for (const channel of ["text", "email"]) {
    const { summary, errors } = prepareRequest({ ...draft, channel, vehicle: "" }, film, undefined, catalogue);
    assert.deepEqual(errors, {});
    assert.match(summary, /Service: Commercial and residential film\nWindow details: 4 office windows$/);
    assert.doesNotMatch(summary, /Vehicle|Tacoma|Quoted separately|\$/);
  }
  const propertyReview = rowsOf({ lines: film, draft, contact: alone.contact });
  assert.equal(propertyReview.Vehicle, undefined);
  assert.equal(propertyReview["Window details"], "4 office windows");

  // Property film plus a seats question is a mixed request: the car matters again and both are named.
  const mixed = [...film, ...asking(seats.id)];
  const missing = validateOnlineRequest({ draft: { ...draft, vehicle: "" }, lines: mixed });
  assert.equal(missing.building, false);
  assert.equal(missing.hasWindows, true);
  assert.match(missing.errors.vehicle, /year, make and model/);
  const online = validateOnlineRequest({ draft, lines: mixed });
  assert.deepEqual(online.errors, {});
  const both = websitePayload({ requestId: "request-6", lines: mixed, draft, contact: online.contact, photos: [] }, records);
  assert.deepEqual(both.services.map(service => service.id), serverIds("item-15"));
  assert.deepEqual([both.vehicle, both.notes, both.windowNotes],
    ["2021 Toyota Tacoma", "Also asking about: Seats & upholstery\nLeather for a Tacoma", "4 office windows"]);
  const text = prepareRequest(draft, mixed, undefined, catalogue);
  assert.equal(text.building, false);
  assert.match(text.summary, /Vehicle: 2021 Toyota Tacoma\nQuoted separately:\nCommercial and residential film: Custom quote\nSeats & upholstery: Custom quote\nNotes: Leather for a Tacoma\nWindow details: 4 office windows$/);
  const review = rowsOf({ lines: mixed, draft, contact: online.contact });
  assert.equal(review.Vehicle, "2021 Toyota Tacoma");
  assert.equal(review.Services, "Commercial and residential film: Custom quote\nSeats & upholstery: Custom quote");
  assert.equal(review["Vehicle details"], "Leather for a Tacoma");

  // Priced car work, property film and a question together.
  const all = [...pick("item-15", "item-11", "item-13"), ...asking(seats.id)];
  const summary = prepareRequest(draft, all, undefined, catalogue).summary;
  assert.match(summary, /Priced subtotal: \$628\nQuoted separately:\nCommercial and residential film: Custom quote\nSeats & upholstery: Custom quote/);
  const sent = websitePayload({ requestId: "request-7", lines: all, draft, contact: online.contact, photos: [] }, records);
  assert.deepEqual(sent.services.map(service => service.id), serverIds("item-15", "item-11", "item-13"));
});

test("notes always leave room for what the customer asked about", () => {
  assert.equal(notesLimit([]), 1400);
  assert.equal(notesLimit(tint), 1500);
  assert.equal(notesLimit([...tint, ...asking(seats.id)]), 1350);
  assert.equal(notesLimit(asking(seats.id)), 1350);

  const fits = (lines, topic) => {
    const notes = "n".repeat(notesLimit(lines));
    assert.deepEqual(validateOnlineRequest({ draft: { ...person, notes }, lines }).errors, {});
    const payload = websitePayload({ lines, draft: { ...person, notes }, category: topic, contact: {}, photos: [] }, records);
    assert.ok(payload.notes.length <= 1500, `${payload.notes.length} characters`);
    assert.ok(payload.notes.endsWith(notes));
    const over = validateOnlineRequest({ draft: { ...person, notes: notes + "n" }, lines });
    assert.equal(over.errors.notes, `Use up to ${notesLimit(lines)} characters.`);
  };
  // The longest leads: one chosen service with every other category asked about, then every category asked.
  for (const chosen of catalogue.categories) {
    const first = estimate.options.find(option => option.category === chosen.id && option.item !== "item-15");
    if (!first) continue;
    fits([...pick(first.id), ...catalogue.categories.filter(group => group !== chosen).map(inquiryLine)]);
  }
  fits(catalogue.categories.map(inquiryLine));
  for (const topic of [...catalogue.categories, undefined]) fits([], topic);
  fits(tint, seats);
});
