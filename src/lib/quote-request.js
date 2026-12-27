import { isBuildingFilmOnly, linePrice, quoteDetails, quoteSummary } from "./quote-details.js";
import { mailWith, smsWith } from "./contact.js";

const EMAIL_RE = /^[^\s@]+@[^\s@.]+\.[^\s@]{2,}$/;
const MAX_EMAIL_LENGTH = 254;
const MAX_ERROR_LENGTH = 240;

export const DEFAULT_SUBMIT_ERROR =
  "Could not send your request right now. Please try again, or use text or email below.";

export function phoneDigits(value) {
  return String(value ?? "").replace(/\D/g, "");
}

export function isValidPhone(value) {
  const phone = String(value ?? "").trim().replace(/\s/g, " ");
  const main = phone.replace(/ *(?:ext\.?|x) *\d{1,6}$/i, "");
  const digits = phoneDigits(main);
  return phone.length <= 40 && /^[+\d(). -]+$/.test(main) && digits.length >= 10 && digits.length <= 15;
}

export function isValidEmail(value) {
  const text = String(value ?? "").trim();
  if (!text || text.length > MAX_EMAIL_LENGTH) return false;
  if (text.includes("..")) return false;
  return EMAIL_RE.test(text);
}

export function normalizeContact({ name = "", phone = "", email = "", preferred = "phone" } = {}) {
  return {
    name: String(name ?? "").trim(),
    phone: String(phone ?? "").trim().replace(/\s/g, " "),
    email: String(email ?? "").trim(),
    preferred: preferred === "email" ? "email" : "phone",
  };
}

export function validateOnlineRequest({ draft = {}, lines = [], contact: rawContact = {} } = {}) {
  const building = isBuildingFilmOnly(lines);
  const hasWindows = lines.some(line => line.item === "item-15");
  const vehicle = building ? "" : String(draft.vehicle ?? "").trim();
  const contact = normalizeContact({
    name: rawContact.name ?? draft.name,
    phone: rawContact.phone ?? draft.phone,
    email: rawContact.email,
    preferred: rawContact.preferred,
  });

  const errors = {};
  if (!building && !vehicle) errors.vehicle = "Add the year, make and model";
  for (const [field, value, limit] of [
    ["vehicle", vehicle, 150], ["name", contact.name, 100],
    ["notes", building ? "" : draft.notes, lines.length ? 1500 : 1400],
    ["windowNotes", hasWindows ? draft.windowNotes : "", 1000],
  ]) {
    if (value?.length > limit) errors[field] = `Use up to ${limit} characters.`;
    if (value && /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) {
      errors[field] = "Remove unsupported characters.";
    }
  }

  if (contact.preferred === "phone") {
    if (!contact.phone) errors.phone = "Add a 10-digit phone number";
    else if (!isValidPhone(contact.phone)) errors.phone = "Add a valid 10-digit phone number";
    if (contact.email && !isValidEmail(contact.email)) {
      errors.email = "Add a valid email address or leave it blank";
    }
  } else {
    if (!contact.email) errors.email = "Add an email address";
    else if (!isValidEmail(contact.email)) errors.email = "Add a valid email address";
    if (contact.phone && !isValidPhone(contact.phone)) {
      errors.phone = "Add a 10-digit number or leave it blank";
    }
  }

  return { building, hasWindows, vehicle, contact, errors };
}

export function requestFingerprint({ lines = [], draft = {}, category, contact = {}, photos = [] } = {}) {
  const building = isBuildingFilmOnly(lines);
  const hasWindows = lines.some(line => line.item === "item-15");
  const normalizedContact = normalizeContact({
    name: contact.name ?? draft.name,
    phone: contact.phone ?? draft.phone,
    email: contact.email,
    preferred: contact.preferred,
  });

  return JSON.stringify({
    category: lines.length ? "" : category?.id ?? "",
    lines: lines.map(line => ({
      id: line.id ?? "",
      version: line.version ?? "",
      item: line.item ?? "",
      category: line.category ?? "",
      label: line.label ?? "",
      variant: line.variant ?? "",
      frontShade: line.frontShade,
      rearShade: line.rearShade,
      price: line.price ?? null,
      from: Boolean(line.from),
    })),
    draft: {
      vehicle: building ? "" : String(draft.vehicle ?? "").trim(),
      notes: building ? "" : String(draft.notes ?? "").trim(),
      windowNotes: hasWindows ? String(draft.windowNotes ?? "").trim() : "",
      requestAppointment: Boolean(draft.requestAppointment),
    },
    contact: normalizedContact,
    photos: Array.isArray(photos) ? photos.map(photo => String(photo ?? "")) : [],
  });
}

export function createRequestId(cryptoObj = globalThis.crypto) {
  if (typeof cryptoObj?.randomUUID === "function") return cryptoObj.randomUUID();
  if (typeof cryptoObj?.getRandomValues === "function") {
    const bytes = new Uint8Array(16);
    cryptoObj.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  throw new Error("Secure random ID generation is unavailable in this browser.");
}

export function resolveRequestId(previous, payload, makeId = createRequestId) {
  const fingerprint = requestFingerprint(payload);
  if (previous && previous.fingerprint === fingerprint && previous.requestId) {
    return { fingerprint, requestId: previous.requestId, reused: true };
  }
  return { fingerprint, requestId: makeId(), reused: false };
}

export function formatOnlineMessage({ lines = [], draft = {}, category, catalogue, contact: rawContact = {}, photoCount = 0 } = {}) {
  const building = isBuildingFilmOnly(lines);
  const contact = normalizeContact({
    name: rawContact.name ?? draft.name,
    phone: rawContact.phone ?? draft.phone,
    email: rawContact.email,
    preferred: rawContact.preferred,
  });
  const vehicle = building ? "" : String(draft.vehicle ?? "").trim();
  const service = lines.length ? "" : category?.label;

  const greeting = draft.requestAppointment
    ? "Hi Carlos, I'd like to schedule an appointment. Could you confirm the price and your next available date?"
    : "Hi Carlos, could you confirm pricing and availability?";

  const core = quoteSummary({ ...draft, lines, service, vehicle, name: contact.name, phone: contact.phone }, catalogue);
  const extras = [
    contact.email && `Email: ${contact.email}`,
    `Preferred reply: ${contact.preferred === "email" ? "Email" : "Phone"}`,
    photoCount > 0 && `Photos ready to attach: ${photoCount}`,
  ].filter(Boolean).join("\n");

  return `${greeting}\n\n${extras ? `${core}\n${extras}` : core}`;
}

export function prepareFallbackLinks({ lines = [], draft = {}, category, catalogue, contact = {}, photoCount = 0 } = {}) {
  const building = isBuildingFilmOnly(lines);
  const vehicle = building ? "" : String(draft.vehicle ?? "").trim();
  const summary = formatOnlineMessage({ lines, draft, category, catalogue, contact, photoCount });
  const topic = building ? "Window film for a home or business" : vehicle || category?.label || "Custom request";
  const subject = `${draft.requestAppointment ? "Appointment" : "Quote"} request: ${topic}`;
  return {
    summary,
    smsHref: smsWith(summary),
    mailHref: mailWith(subject, summary),
  };
}

export function onlineReviewRows({
  lines = [],
  draft = {},
  category,
  contact: rawContact = {},
  photoCount = 0,
  includeServices = true,
} = {}) {
  const building = isBuildingFilmOnly(lines);
  const hasWindows = lines.some(line => line.item === "item-15");
  const contact = normalizeContact({
    name: rawContact.name ?? draft.name,
    phone: rawContact.phone ?? draft.phone,
    email: rawContact.email,
    preferred: rawContact.preferred,
  });
  const vehicle = building ? "" : String(draft.vehicle ?? "").trim();
  const notes = building ? "" : String(draft.notes ?? "").trim();
  const windowNotes = hasWindows ? String(draft.windowNotes ?? "").trim() : "";
  const details = quoteDetails({ lines });

  const rows = [
    { label: "Preferred reply", value: contact.preferred === "email" ? "Email" : "Phone" },
    contact.name && { label: "Name", value: contact.name },
    (contact.phone || contact.preferred === "phone") && {
      label: "Phone",
      value: contact.phone || "Not entered yet",
    },
    (contact.email || contact.preferred === "email") && {
      label: "Email",
      value: contact.email || "Not entered yet",
    },
    !building && { label: "Vehicle", value: vehicle || "Not entered yet" },
    includeServices && !lines.length && { label: "Service", value: category?.label || "Not sure yet" },
    includeServices && lines.length > 0 && {
      label: lines.length === 1 ? "Service" : "Services",
      value: lines.map(line => `${line.label}: ${linePrice(line)}`).join("\n"),
    },
    includeServices && lines.length > 0 && details.total != null && {
      label: details.totalLabel,
      value: linePrice({ price: details.total, from: details.from }),
    },
    notes && { label: hasWindows ? "Vehicle details" : "Project details", value: notes },
    windowNotes && { label: "Window details", value: windowNotes },
    {
      label: "Appointment",
      value: draft.requestAppointment ? "Requested (pending Carlos's confirmation)" : "Quote only (by appointment)",
    },
    photoCount > 0 && { label: "Photos", value: `${photoCount} ${photoCount === 1 ? "photo" : "photos"} attached` },
  ].filter(Boolean);

  return { rows, building, hasWindows, contact };
}

export function safeErrorMessage(error) {
  const raw = typeof error?.message === "string" ? error.message.replace(/\s+/g, " ").trim() : "";
  if (!raw) return DEFAULT_SUBMIT_ERROR;
  return raw.length > MAX_ERROR_LENGTH ? `${raw.slice(0, MAX_ERROR_LENGTH - 3).trimEnd()}...` : raw;
}
