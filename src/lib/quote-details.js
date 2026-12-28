import { money, resolveService } from "./catalogue-format.js";
import { mailWith, smsWith } from "./contact.js";

const INVISIBLE_FORMAT_RE = /[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;
const UNICODE_DASH_RE = /[\u2010-\u2013\u2212]/g;
const PHONE_EXT_RE = / *(?:ext\.?|x) *\d{1,6}$/i;
const PHONE_MAIN_RE = /^\+?[\d(). -]+$/;

export function cleanPhone(value) {
  return String(value ?? "")
    .replace(INVISIBLE_FORMAT_RE, "")
    .replace(UNICODE_DASH_RE, "-")
    .replace(/\s+/g, " ")
    .trim();
}

export function phoneDigits(value) {
  return String(value ?? "").replace(/\D/g, "");
}

export function isValidPhone(value) {
  const phone = cleanPhone(value);
  const main = phone.replace(PHONE_EXT_RE, "");
  const digits = phoneDigits(main);
  return phone.length <= 40 && PHONE_MAIN_RE.test(main) && digits.length >= 10 && digits.length <= 15;
}

export function phoneError(value, { required = false } = {}) {
  const phone = cleanPhone(value);
  if (!phone) {
    return required ? "Add a 10-digit phone number so Carlos can call or text you." : undefined;
  }
  if (isValidPhone(phone)) return undefined;
  const main = phone.replace(PHONE_EXT_RE, "");
  const digits = phoneDigits(main);
  if (phone.length > 40 || digits.length > 15) {
    return required
      ? "That number is too long. Enter a 10-digit phone number."
      : "That number is too long. Enter a 10-digit number or leave it blank.";
  }
  if (!PHONE_MAIN_RE.test(main)) {
    return required
      ? "Use digits only for your 10-digit phone number."
      : "Use digits only for a 10-digit number, or leave it blank.";
  }
  return required
    ? "Add a 10-digit phone number, including the area code."
    : "Add a 10-digit number with area code, or leave it blank.";
}

export function requestTopic({ building, vehicle, category, lines = [] }) {
  if (building) return "Window film for a home or business";
  if (vehicle) return vehicle;
  if (category?.label) return category.label;
  if (lines.length === 1 && lines[0]?.label) return lines[0].label;
  if (lines.length > 1) return `${lines.length} services`;
  return "Custom request";
}

const choices = {
  "item-01": "Seat covers",
  "item-02": "Seat covers",
  "item-03": "Seat covers",
  "item-10": "Tint coverage",
  "item-11": "Tint coverage",
  "item-12": "Tint coverage",
  "item-16": "XPEL coverage",
};

const serviceLabels = {
  "item-01": "Alea custom leather, diamond stitch",
  "item-03": "OEM covers, both front seats",
  "item-05": "Alea heated seats, front pair",
  "item-06": "Alea heated seats, rear pair",
};

export function serviceOptions(category) {
  return category.items.flatMap(item => {
    const line = {
      id: item.id,
      item: item.id,
      category: category.id,
      variant: item.variant,
      group: choices[item.id],
      label: serviceLabels[item.id] || item.quoteLabel,
      price: item.price.amount,
      from: item.price.kind === "starting",
    };
    if (!item.options.length) return line;
    return item.options.map((option, index) => ({
      ...line,
      id: `${item.id}-${index}`,
      label: `XPEL film, ${option.name}`,
      variant: option.covers,
      price: option.amount,
      from: option.price.startsWith("From "),
    }));
  });
}

export function toggleOption(selected, option) {
  if (selected.some(line => line.id === option.id)) return selected.filter(line => line.id !== option.id);
  const retained = option.group ? selected.filter(line => line.group !== option.group) : selected;
  return [...retained, option];
}

export function linePrice({ price, from }) {
  return price == null ? "Custom quote" : `${from ? "From " : ""}${money(price)}`;
}

export const buildingFilmId = "item-15";
const isBuildingFilm = line => line.item === buildingFilmId;

// A mixed request still needs the vehicle for its automotive work.
export function isBuildingFilmOnly(lines) {
  return lines.length > 0 && lines.every(isBuildingFilm);
}

// A category the customer wants quoted without choosing one of its services. It travels with
// the estimate as a custom-quote line, so totals, summaries and reviews never imply a price.
const ASK = "ask-";
export const isInquiry = line => Boolean(line?.inquiry);
export const inquiryCategory = id => String(id).startsWith(ASK) ? String(id).slice(ASK.length) : null;
export function inquiryLine(category) {
  return { id: ASK + category.id, inquiry: true, category: category.id, label: category.label, price: null, from: false };
}

// A request opened from a service page the estimate does not cover yet. That page's work is
// offered, never added, so a started estimate only changes when the customer says so.
export function serviceOffer({ category, lines = [], options = [], declined } = {}) {
  if (!category || !lines.length || declined === category.id) return null;
  if (lines.some(line => line.category === category.id)) return null;
  const choices = options.filter(option => option.category === category.id);
  if (!choices.length) return null;
  return { category, option: choices.length === 1 ? choices[0] : null };
}

// VenPro receives services by ID, so whatever else the customer asked about leads their notes.
export function requestLead(lines = [], category) {
  const asked = lines.filter(isInquiry).map(line => line.label).join(", ");
  if (lines.some(line => !isInquiry(line))) return asked && `Also asking about: ${asked}`;
  return asked || category?.label || "General quote request";
}

// Notes hold 1,500 characters in all. Leave room for that lead.
export function notesLimit(lines = []) {
  if (lines.some(isInquiry)) return 1350;
  return lines.length ? 1500 : 1400;
}

export const emptyDraft = Object.freeze({
  channel: "text", vehicle: "", name: "", phone: "", email: "", preferredReply: "phone",
  notes: "", windowNotes: "", requestAppointment: false,
});

// Everything a customer builds before sending: chosen services, the categories they only asked
// about, their details and their photos. Clearing replaces all of it at once, so nothing added
// here later can be left behind by one of the "Clear all" controls.
export function blankRequest({ picks = [], asked = [], cleared = 0 } = {}) {
  return { picks, asked, draft: emptyDraft, photos: [], cleared };
}

const applied = (update, current) => typeof update === "function" ? update(current) : update;

export function requestReducer(state, action) {
  switch (action.type) {
    case "services": {
      const picks = applied(action.update, state.picks);
      // A chosen service says more than a general question about its category.
      return { ...state, picks, asked: state.asked.filter(id => !picks.some(line => line.category === id)) };
    }
    case "ask":
      return state.asked.includes(action.category) || state.picks.some(line => line.category === action.category)
        ? state
        : { ...state, asked: [...state.asked, action.category] };
    case "unask":
      return { ...state, asked: state.asked.filter(id => id !== action.category) };
    case "draft":
      return { ...state, draft: applied(action.update, state.draft) };
    case "photos":
      return { ...state, photos: applied(action.update, state.photos) };
    case "clear":
      return blankRequest({ cleared: state.cleared + 1 });
    default:
      return state;
  }
}

export function quoteDetails({ lines = [], from = false } = {}) {
  const priced = lines.filter(line => line.price != null);
  const custom = lines.filter(line => line.price == null);
  const total = priced.length ? priced.reduce((sum, line) => sum + line.price, 0) : null;
  return {
    lines, priced, custom, total,
    from: total != null && (from || priced.some(line => line.from)),
    totalLabel: custom.length ? "Priced subtotal" : "Estimated total",
  };
}

function customerNotes(notes, { lines, total, from }, item) {
  if (lines.length && total != null) {
    const generated = lines.map(line => `${line.label}: ${linePrice(line).replace(/^From /, "from ")}`).join(". ");
    const estimate = `${generated}. Estimate: ${from ? "from " : ""}${money(total)}.`;
    if (notes.startsWith(estimate)) return notes.slice(estimate.length).trimStart();
  }
  if (item?.id === "item-10" || item?.id === "item-11") {
    const suffix = ` Price Book: ${item.price.label}.`;
    if (notes.startsWith("Vehicle: ") && notes.endsWith(suffix) && (!lines.length || lines.some(line => line.item === item.id && line.price === item.price.amount))) {
      return notes.slice(0, -suffix.length);
    }
  }
  return notes;
}

export function quoteForm(request, catalogue) {
  const { service = "", notes = "" } = request;
  const details = quoteDetails(request);
  const label = resolveService(service, catalogue) || service;
  const item = catalogue.items.find(entry => entry.quoteLabel === label);
  return {
    name: "", phone: "", vehicle: "",
    service: label,
    notes: customerNotes(notes, details, item),
    ...details,
  };
}

export function quoteSummary(form, catalogue) {
  const { lines = [], service, notes } = form;
  const item = catalogue.items.find(entry => entry.quoteLabel === service);
  const { priced, custom, total, from, totalLabel } = quoteDetails(form);
  const building = isBuildingFilmOnly(lines);
  return [
    form.name?.trim() && `Name: ${form.name.trim()}`,
    form.phone?.trim() && `Phone: ${form.phone.trim()}`,
    !building && form.vehicle?.trim() && `Vehicle: ${form.vehicle.trim()}`,
    ...(!lines.length ? [
      `Service: ${service || "Not sure yet"}`,
      item && `Price book: ${item.price.label}`,
    ] : [
      service && !lines.some(line => line.label === service) ? `Service: ${service}` : priced.length > 0 && "Services:",
      ...priced.map(line => `${line.label}: ${linePrice(line)}`),
      total != null && `${totalLabel}: ${linePrice({ price: total, from })}`,
      !building && custom.length > 0 && "Quoted separately:",
      ...custom.map(line => building ? `Service: ${line.label}` : `${line.label}: ${linePrice(line)}`),
    ]),
    !building && notes?.trim() && `Notes: ${notes.trim()}`,
    lines.some(isBuildingFilm) && form.windowNotes?.trim() && `Window details: ${form.windowNotes.trim()}`,
  ].filter(Boolean).join("\n");
}

function requestMessage(form, catalogue) {
  const greeting = form.requestAppointment
    ? "Hi Carlos, I'd like to schedule an appointment. Could you confirm the price and your next available date?"
    : "Hi Carlos, could you confirm pricing and availability?";
  return `${greeting}\n\n${quoteSummary(form, catalogue)}`;
}

export function prepareRequest(draft, lines, category, catalogue) {
  const building = isBuildingFilmOnly(lines);
  const hasWindows = lines.some(isBuildingFilm);
  const vehicle = building ? "" : String(draft?.vehicle ?? "").trim();
  const email = draft?.channel === "email";
  const phone = email ? cleanPhone(draft?.phone) : "";
  const errors = {};
  if (!building && !vehicle) {
    errors.vehicle = hasWindows
      ? "Add your vehicle's year, make and model for the car work."
      : "Add your vehicle's year, make and model.";
  }
  const phoneIssue = phoneError(phone, { required: false });
  if (phoneIssue) errors.phone = phoneIssue;

  const service = lines.length ? "" : category?.label;
  const summary = requestMessage({ ...draft, lines, service, vehicle, phone }, catalogue);
  const subject = requestTopic({ building, vehicle, category, lines });
  return {
    building, hasWindows, errors, summary,
    href: email ? mailWith(`${draft?.requestAppointment ? "Appointment" : "Quote"} request: ${subject}`, summary) : smsWith(summary),
  };
}

// A photo from a service page is about that service. Keep the full estimate intact.
export function photoMessage({ lines, vehicle, windowNotes, category }, catalogue) {
  const relevant = category ? lines.filter(line => line.category === category.id) : lines;
  if (relevant.length) return requestMessage({ lines: relevant, vehicle, windowNotes }, catalogue);
  const topic = category ? ` for ${category.label.toLowerCase()}` : "";
  return `Hi Carlos, I'd like a quote${topic}.${vehicle?.trim() ? ` I drive a ${vehicle.trim()}.` : ""}`;
}
