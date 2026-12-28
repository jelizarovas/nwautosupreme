import {
  cleanPhone,
  isBuildingFilmOnly,
  isValidPhone,
  linePrice,
  notesLimit,
  phoneDigits,
  phoneError,
  quoteDetails,
  quoteSummary,
  requestTopic,
} from "./quote-details.js";
import { mailWith, smsWith } from "./contact.js";

const INVISIBLE_FORMAT_RE = /[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;
const CONTROL_CHAR_RE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
const ANY_CONTROL_RE = /[\u0000-\u001f\u007f]/;
const DOMAIN_LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
const TLD_RE = /^(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/i;
const INTERNAL_ERROR_RE = /\b(?:TypeError|ReferenceError|SyntaxError|RangeError|DOMException|Failed to fetch|NetworkError|Unexpected token|AbortError)\b/i;
const MAX_EMAIL_LENGTH = 254;
const MAX_ERROR_LENGTH = 240;

export const DEFAULT_SUBMIT_ERROR =
  "Could not send your request right now. Please try again, or use text or email below.";

export { isValidPhone, phoneDigits };

function cleanEmail(value) {
  return String(value ?? "").replace(INVISIBLE_FORMAT_RE, "").trim();
}

export function isValidEmail(value) {
  const text = cleanEmail(value);
  if (!text || text.length > MAX_EMAIL_LENGTH || ANY_CONTROL_RE.test(text) || /\s/.test(text)) return false;
  const at = text.indexOf("@");
  if (at <= 0 || at !== text.lastIndexOf("@")) return false;
  const local = text.slice(0, at);
  const domain = text.slice(at + 1);
  if (local.length > 64 || local.startsWith(".") || local.endsWith(".") || local.includes("..")) return false;
  const labels = domain.split(".");
  if (labels.length < 2) return false;
  if (!labels.every(label => DOMAIN_LABEL_RE.test(label))) return false;
  return TLD_RE.test(labels[labels.length - 1]);
}

function emailError(value, { required = false } = {}) {
  const email = cleanEmail(value);
  if (!email) {
    return required ? "Add an email address so Carlos can reply." : undefined;
  }
  if (isValidEmail(email)) return undefined;
  if (/\s/.test(email)) {
    return required
      ? "Remove spaces to enter a valid email address (like name@example.com)."
      : "Remove spaces for a valid email address, or leave it blank.";
  }
  return required
    ? "Add a valid email address, like name@example.com."
    : "Add a valid email address (like name@example.com), or leave it blank.";
}

export function normalizeContact({ name = "", phone = "", email = "", preferred = "phone" } = {}) {
  return {
    name: String(name ?? "").trim(),
    phone: cleanPhone(phone),
    email: cleanEmail(email),
    preferred: preferred === "email" ? "email" : "phone",
  };
}

// The draft holds every contact detail. A caller may still pass its own, already checked copy.
function requestContact(draft = {}, contact = {}) {
  return normalizeContact({
    name: contact.name ?? draft.name,
    phone: contact.phone ?? draft.phone,
    email: contact.email ?? draft.email,
    preferred: contact.preferred ?? draft.preferredReply,
  });
}

export function validateOnlineRequest({ draft = {}, lines = [], contact: rawContact = {} } = {}) {
  const building = isBuildingFilmOnly(lines);
  const hasWindows = lines.some(line => line.item === "item-15");
  const vehicle = building ? "" : String(draft.vehicle ?? "").trim();
  const notes = building ? "" : String(draft.notes ?? "").trim();
  const windowNotes = hasWindows ? String(draft.windowNotes ?? "").trim() : "";
  const contact = requestContact(draft, rawContact);

  const errors = {};
  if (!building && !vehicle) {
    errors.vehicle = hasWindows
      ? "Add your vehicle's year, make and model for the car work."
      : "Add your vehicle's year, make and model.";
  }
  for (const [field, value, limit] of [
    ["vehicle", vehicle, 150],
    ["name", contact.name, 100],
    ["notes", notes, notesLimit(lines)],
    ["windowNotes", windowNotes, 1000],
  ]) {
    if (value.length > limit) errors[field] = `Use up to ${limit} characters.`;
    if (value && CONTROL_CHAR_RE.test(value)) {
      errors[field] = "Remove unsupported characters.";
    }
  }

  const phoneIssue = phoneError(contact.phone, { required: contact.preferred === "phone" });
  const emailIssue = emailError(contact.email, { required: contact.preferred === "email" });
  if (contact.preferred === "phone") {
    if (phoneIssue) errors.phone = phoneIssue;
    if (emailIssue) errors.email = emailIssue;
  } else {
    if (emailIssue) errors.email = emailIssue;
    if (phoneIssue) errors.phone = phoneIssue;
  }

  return { building, hasWindows, vehicle, contact, errors };
}

export function requestFingerprint({ lines = [], draft = {}, category, contact = {}, photos = [] } = {}) {
  const building = isBuildingFilmOnly(lines);
  const hasWindows = lines.some(line => line.item === "item-15");
  const normalizedContact = requestContact(draft, contact);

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

// An ID may be reused to retry the request it was made for, never once that request was cleared.
export const retryKey = (previous, mark) => previous?.mark === mark ? previous : null;

export function resolveRequestId(previous, payload, makeId = createRequestId) {
  const fingerprint = requestFingerprint(payload);
  if (previous && previous.fingerprint === fingerprint && previous.requestId) {
    return { fingerprint, requestId: previous.requestId, reused: true };
  }
  return { fingerprint, requestId: makeId(), reused: false };
}

export function formatOnlineMessage({ lines = [], draft = {}, category, catalogue, contact: rawContact = {}, photoCount = 0 } = {}) {
  const building = isBuildingFilmOnly(lines);
  const contact = requestContact(draft, rawContact);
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
  const topic = requestTopic({ building, vehicle, category, lines });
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
  const contact = requestContact(draft, rawContact);
  const vehicle = building ? "" : String(draft.vehicle ?? "").trim();
  const notes = building ? "" : String(draft.notes ?? "").trim();
  const windowNotes = hasWindows ? String(draft.windowNotes ?? "").trim() : "";
  const details = quoteDetails({ lines });

  const rows = [
    includeServices && !lines.length && { label: "Service", value: category?.label || "Not sure yet" },
    includeServices && lines.length > 0 && {
      label: lines.length === 1 ? "Service" : "Services",
      value: lines.map(line => `${line.label}: ${linePrice(line)}`).join("\n"),
    },
    includeServices && lines.length > 0 && details.total != null && {
      label: details.totalLabel,
      value: linePrice({ price: details.total, from: details.from }),
    },
    !building && { label: "Vehicle", value: vehicle || "Not entered yet" },
    notes && { label: hasWindows ? "Vehicle details" : "Project details", value: notes },
    windowNotes && { label: "Window details", value: windowNotes },
    photoCount > 0 && { label: "Photos", value: `${photoCount} ${photoCount === 1 ? "photo" : "photos"} attached` },
    {
      label: "Appointment",
      value: draft.requestAppointment ? "Requested (pending Carlos's confirmation)" : "Quote only (by appointment)",
    },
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
  ].filter(Boolean);

  return { rows, building, hasWindows, contact };
}

export function safeErrorMessage(error) {
  const raw = typeof error?.message === "string"
    ? error.message.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim()
    : "";
  if (!raw || INTERNAL_ERROR_RE.test(raw)) return DEFAULT_SUBMIT_ERROR;
  return raw.length > MAX_ERROR_LENGTH ? `${raw.slice(0, MAX_ERROR_LENGTH - 3).trimEnd()}...` : raw;
}
