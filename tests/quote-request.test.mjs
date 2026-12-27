import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import raw from "../src/assets/catalogue.json" with { type: "json" };
import { buildCatalogue } from "../src/lib/catalogue-format.js";
import { serviceOptions, toggleOption } from "../src/lib/quote-details.js";
import {
  DEFAULT_SUBMIT_ERROR,
  createRequestId,
  formatOnlineMessage,
  isValidEmail,
  isValidPhone,
  onlineReviewRows,
  prepareFallbackLinks,
  requestFingerprint,
  resolveRequestId,
  safeErrorMessage,
  validateOnlineRequest,
} from "../src/lib/quote-request.js";
import {
  MAX_INPUT_PHOTO_BYTES,
  MAX_PHOTO_BYTES,
  MAX_PHOTOS,
  decodedBase64Bytes,
  encodeImageToJpegBase64,
  fitDimensions,
  preparePhotoFile,
  stripJpegDataUrl,
  validatePhotoFile,
} from "../src/lib/quote-photos.js";

const root = path.resolve(import.meta.dirname, "..");
const catalogue = buildCatalogue(raw);
const options = catalogue.categories.flatMap(serviceOptions);
const select = (...ids) => ids.reduce((selected, id) => toggleOption(selected, options.find(option => option.id === id)), []);

test("online validation enforces vehicle and preferred contact while allowing optional name and secondary contact", () => {
  const missingPhone = validateOnlineRequest({
    draft: { vehicle: "2021 Toyota Tacoma", name: "", phone: "" },
    lines: select("item-10"),
    contact: { preferred: "phone", email: "" },
  });
  assert.equal(missingPhone.errors.vehicle, undefined);
  assert.match(missingPhone.errors.phone, /10-digit/);
  assert.equal(missingPhone.errors.email, undefined);

  const validPhone = validateOnlineRequest({
    draft: { vehicle: " 2021 Toyota Tacoma ", name: "", phone: "(425) 555-0199" },
    lines: select("item-10"),
    contact: { preferred: "phone", email: "" },
  });
  assert.deepEqual(validPhone.errors, {});
  assert.deepEqual(validPhone.contact, {
    name: "",
    phone: "(425) 555-0199",
    email: "",
    preferred: "phone",
  });

  const validEmail = validateOnlineRequest({
    draft: { vehicle: "2022 Subaru Outback", name: "Alex", phone: "" },
    lines: select("item-01"),
    contact: { preferred: "email", email: " alex@example.com " },
  });
  assert.deepEqual(validEmail.errors, {});
  assert.deepEqual(validEmail.contact, {
    name: "Alex",
    phone: "",
    email: "alex@example.com",
    preferred: "email",
  });

  const badOptionalCallback = validateOnlineRequest({
    draft: { vehicle: "2022 Subaru Outback", phone: "555" },
    lines: select("item-01"),
    contact: { preferred: "email", email: "alex@example.com" },
  });
  assert.equal(badOptionalCallback.errors.email, undefined);
  assert.match(badOptionalCallback.errors.phone, /10-digit/);

  const badOptionalEmail = validateOnlineRequest({
    draft: { vehicle: "2022 Subaru Outback", phone: "4255550199" },
    lines: select("item-01"),
    contact: { preferred: "phone", email: "not-an-email" },
  });
  assert.equal(badOptionalEmail.errors.phone, undefined);
  assert.match(badOptionalEmail.errors.email, /valid email/);
});

test("home and business film only omits vehicle requirement, while mixed requests still require a vehicle", () => {
  const buildingOnly = validateOnlineRequest({
    draft: { vehicle: "", phone: "(425) 555-0199" },
    lines: select("item-15"),
    contact: { preferred: "phone" },
  });
  assert.equal(buildingOnly.building, true);
  assert.equal(buildingOnly.hasWindows, true);
  assert.deepEqual(buildingOnly.errors, {});

  const mixed = validateOnlineRequest({
    draft: { vehicle: "", phone: "(425) 555-0199" },
    lines: select("item-15", "item-10"),
    contact: { preferred: "phone" },
  });
  assert.equal(mixed.building, false);
  assert.equal(mixed.hasWindows, true);
  assert.match(mixed.errors.vehicle, /year, make and model/i);
});

test("phone and email validators accept reachable formats and reject malformed values", () => {
  assert.equal(isValidPhone("(425) 555-0199"), true);
  assert.equal(isValidPhone("14255550199"), true);
  assert.equal(isValidPhone("(425) 555-0199 ext. 12"), true);
  assert.equal(isValidPhone("425-555"), false);

  assert.equal(isValidEmail("customer+tint@example.co"), true);
  assert.equal(isValidEmail("bad..dots@example.com"), false);
  assert.equal(isValidEmail("missing-domain@"), false);
  assert.equal(isValidEmail("no-at.example.com"), false);
});

test("requestId stays stable across unchanged retries and rotates when any payload detail changes", () => {
  const basePayload = {
    lines: select("item-10"),
    draft: { vehicle: "2021 Toyota Tacoma", notes: "35% front", windowNotes: "", requestAppointment: true },
    category: catalogue.categories[0],
    contact: { name: "Alex", phone: "(425) 555-0199", email: "", preferred: "phone" },
    photos: ["abc123=="],
  };

  let seq = 0;
  const makeId = () => `00000000-0000-4000-8000-00000000000${++seq}`;

  const first = resolveRequestId(null, basePayload, makeId);
  assert.equal(first.reused, false);
  assert.equal(first.requestId, "00000000-0000-4000-8000-000000000001");

  // Retry with identical semantic content (including whitespace padding) reuses the exact same requestId.
  const retry = resolveRequestId(first, {
    ...basePayload,
    draft: { ...basePayload.draft, vehicle: "  2021 Toyota Tacoma  " },
    contact: { ...basePayload.contact, name: " Alex " },
  }, makeId);
  assert.equal(retry.reused, true);
  assert.equal(retry.requestId, first.requestId);

  // Editing any field rotates to a fresh requestId.
  const editedNotes = resolveRequestId(retry, {
    ...basePayload,
    draft: { ...basePayload.draft, notes: "20% rear too" },
  }, makeId);
  assert.equal(editedNotes.reused, false);
  assert.notEqual(editedNotes.requestId, first.requestId);

  const editedPhotos = resolveRequestId(editedNotes, {
    ...basePayload,
    draft: { ...basePayload.draft, notes: "20% rear too" },
    photos: [],
  }, makeId);
  assert.equal(editedPhotos.reused, false);
  assert.notEqual(editedPhotos.requestId, editedNotes.requestId);

  const editedAppointment = resolveRequestId(editedPhotos, {
    ...basePayload,
    draft: { ...basePayload.draft, notes: "20% rear too", requestAppointment: false },
    photos: [],
  }, makeId);
  assert.equal(editedAppointment.reused, false);
  assert.notEqual(editedAppointment.requestId, editedPhotos.requestId);

  // Real createRequestId generates RFC 4122 UUID strings.
  const realId = createRequestId();
  assert.match(realId, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
  assert.equal(requestFingerprint(basePayload), requestFingerprint({ ...basePayload, category: catalogue.categories[1] }));
  assert.notEqual(requestFingerprint({ ...basePayload, lines: [] }), requestFingerprint({ ...basePayload, lines: [], category: catalogue.categories[1] }));
  assert.notEqual(requestFingerprint(basePayload), requestFingerprint({ ...basePayload, lines: basePayload.lines.map(line => ({ ...line, version: "changed" })) }));
});

test("online validation covers pasted phone spacing and oversized drafts from other channels", () => {
  const draft = { name: "X".repeat(101), vehicle: "X".repeat(151), notes: "X".repeat(1401), phone: "425\u00a0555\u202f0123" };
  const { contact, errors } = validateOnlineRequest({ draft });
  assert.equal(contact.phone, "425 555 0123");
  assert.deepEqual(Object.keys(errors).sort(), ["name", "notes", "vehicle"]);
  const film = validateOnlineRequest({ draft: { ...draft, windowNotes: "X".repeat(1001) }, lines: select("item-15") });
  assert.deepEqual(Object.keys(film.errors).sort(), ["name", "windowNotes"]);
});

test("review rows and fallback links accurately retain personal details, estimates, appointment status and photo count", () => {
  const lines = select("item-10", "item-15");
  const draft = {
    vehicle: "2023 Ford Bronco",
    notes: "Prefer ceramic tint",
    windowNotes: "4 storefront panes",
    requestAppointment: true,
  };
  const contact = { name: "Jordan", phone: "(425) 555-0142", email: "jordan@example.com", preferred: "email" };

  const review = onlineReviewRows({ lines, draft, category: catalogue.categories[1], contact, photoCount: 2 });
  const map = Object.fromEntries(review.rows.map(row => [row.label, row.value]));
  assert.equal(map["Preferred reply"], "Email");
  assert.equal(map.Name, "Jordan");
  assert.equal(map.Phone, "(425) 555-0142");
  assert.equal(map.Email, "jordan@example.com");
  assert.equal(map.Vehicle, "2023 Ford Bronco");
  assert.match(map.Services, /Full window tint, sedan: \$399/);
  assert.match(map.Services, /Commercial and residential film: Custom quote/);
  assert.equal(map["Priced subtotal"], "$399");
  assert.equal(map["Vehicle details"], "Prefer ceramic tint");
  assert.equal(map["Window details"], "4 storefront panes");
  assert.match(map.Appointment, /pending/i);
  assert.equal(map.Photos, "2 photos attached");

  const fallback = prepareFallbackLinks({ lines, draft, category: catalogue.categories[1], catalogue, contact, photoCount: 2 });
  assert.match(fallback.summary, /Name: Jordan/);
  assert.match(fallback.summary, /Phone: \(425\) 555-0142/);
  assert.match(fallback.summary, /Email: jordan@example\.com/);
  assert.match(fallback.summary, /Preferred reply: Email/);
  assert.match(fallback.summary, /Photos ready to attach: 2/);
  assert.equal(new URL(fallback.smsHref).searchParams.get("body"), fallback.summary);
  assert.equal(new URL(fallback.mailHref).searchParams.get("body"), fallback.summary);
  assert.match(new URL(fallback.mailHref).searchParams.get("subject"), /Appointment request: 2023 Ford Bronco/);
  assert.equal(formatOnlineMessage({ lines, draft, category: catalogue.categories[1], catalogue, contact, photoCount: 2 }), fallback.summary);
});

test("safeErrorMessage preserves clean user messages and falls back safely", () => {
  assert.equal(safeErrorMessage(new Error("  Service temporarily unavailable.  ")), "Service temporarily unavailable.");
  assert.equal(safeErrorMessage(new Error("")), DEFAULT_SUBMIT_ERROR);
  assert.equal(safeErrorMessage(null), DEFAULT_SUBMIT_ERROR);
});

test("photo utilities validate files, measure base64 bytes, strip prefixes and fit dimensions", () => {
  assert.equal(MAX_PHOTOS, 3);
  assert.equal(MAX_PHOTO_BYTES, 180 * 1024);

  const sample = Buffer.from("hello world").toString("base64");
  assert.equal(decodedBase64Bytes(sample), 11);
  assert.equal(decodedBase64Bytes("not valid!"), 0);
  assert.equal(stripJpegDataUrl(`data:image/jpeg;base64,${sample}`), sample);
  assert.equal(stripJpegDataUrl(`data:image/png;base64,${sample}`), "");

  assert.deepEqual(fitDimensions(4000, 2000, 1280), { width: 1280, height: 640 });
  assert.deepEqual(fitDimensions(800, 600, 1280), { width: 800, height: 600 });

  assert.equal(validatePhotoFile({ name: "photo.jpg", type: "image/jpeg", size: 1024 }).ok, true);
  assert.equal(validatePhotoFile({ name: "vector.svg", type: "image/svg+xml", size: 1024 }).ok, false);
  assert.equal(validatePhotoFile({ name: "doc.pdf", type: "application/pdf", size: 1024 }).ok, false);
  assert.equal(validatePhotoFile({ name: "empty.jpg", type: "image/jpeg", size: 0 }).ok, false);
  assert.equal(validatePhotoFile({ name: "huge.jpg", type: "image/jpeg", size: MAX_INPUT_PHOTO_BYTES + 1 }).ok, false);
});

test("canvas re-encoding steps down until <= 180 KiB, strips prefix, fills white and cleans up decoder", async () => {
  const fills = [];
  const draws = [];
  const qualities = [];

  const createCanvas = () => {
    const canvas = {
      width: 0,
      height: 0,
      getContext() {
        return {
          set fillStyle(val) { fills.push(val); },
          fillRect(x, y, w, h) { fills.push([x, y, w, h]); },
          drawImage(_img, x, y, w, h) { draws.push([x, y, w, h]); },
        };
      },
      toDataURL(mime, quality) {
        assert.equal(mime, "image/jpeg");
        qualities.push(quality);
        // Simulate oversized output at high dimension/quality, fitting once quality <= 0.68 and width <= 960.
        const byteCount = canvas.width > 960 ? MAX_PHOTO_BYTES + 4096 : 42_000;
        const payload = Buffer.alloc(byteCount, 0xaa).toString("base64");
        return `data:image/jpeg;base64,${payload}`;
      },
    };
    return canvas;
  };

  let released = false;
  const prepared = await preparePhotoFile(
    { name: "IMG_1024.PNG", type: "image/png", size: 2_500_000 },
    {
      decode: async () => ({
        source: { mock: true },
        width: 3000,
        height: 2000,
        release: () => { released = true; },
      }),
      createCanvas,
    },
  );

  assert.equal(released, true);
  assert.equal(prepared.name, "IMG_1024.jpg");
  assert.equal(prepared.type, "image/jpeg");
  assert.equal(prepared.width, 960);
  assert.equal(prepared.height, 640);
  assert.equal(prepared.bytes, 42_000);
  assert.ok(prepared.bytes <= MAX_PHOTO_BYTES);
  assert.doesNotMatch(prepared.base64, /^data:/);
  assert.match(prepared.previewUrl, /^data:image\/jpeg;base64,/);
  assert.equal(fills[0], "#ffffff");
  assert.ok(draws.length >= 2);
  assert.ok(qualities.length >= 4);

  // Rejects cleanly when canvas cannot compress under 180 KiB.
  assert.throws(() => encodeImageToJpegBase64({}, 2000, 1500, {
    createCanvas: () => ({
      width: 0,
      height: 0,
      getContext: () => ({ fillStyle: "", fillRect() {}, drawImage() {} }),
      toDataURL: () => `data:image/jpeg;base64,${Buffer.alloc(MAX_PHOTO_BYTES + 1024, 1).toString("base64")}`,
    }),
  }), /180 KB/);

  // Rejects extreme pixel dimensions before allocating canvas.
  assert.throws(() => encodeImageToJpegBase64({}, 10000, 5000, { createCanvas }), /too large/i);
});

test("QuoteDialog and helpers follow VenPro contract and privacy/copy guardrails", async () => {
  const files = [
    "src/components/QuoteDialog.jsx",
    "src/components/QuoteDialog.css",
    "src/lib/quote-request.js",
    "src/lib/quote-photos.js",
  ];
  const contents = await Promise.all(files.map(file => fs.readFile(path.join(root, file), "utf8")));
  const [dialog] = contents;

  assert.match(dialog, /import\s*\{[^}]*\bwebsiteEnabled\b[^}]*\}\s*from\s*"\.\.\/lib\/venpro\.js"/);
  assert.match(dialog, /import\s*\{[^}]*\bsubmitWebsiteRequest\b[^}]*\}\s*from\s*"\.\.\/lib\/venpro\.js"/);
  assert.doesNotMatch(dialog, /href=\{TEL\}/);

  for (let i = 0; i < files.length; i += 1) {
    const text = contents[i];
    assert.doesNotMatch(text, /\u2014/, `No em dashes in ${files[i]}`);
    assert.doesNotMatch(text, /\bconsole\./, `No console logging in ${files[i]}`);
    assert.doesNotMatch(text, /\b(localStorage|sessionStorage)\b/, `No web storage writes in ${files[i]}`);
    assert.doesNotMatch(text, /history\.(pushState|replaceState)|location\.(search|hash)\s*=/, `No URL state writes in ${files[i]}`);
  }
});
