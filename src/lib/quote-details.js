import { money, resolveService } from "./catalogue-format.js";
import { mailWith, smsWith } from "./contact.js";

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
  const vehicle = building ? "" : draft.vehicle.trim();
  const email = draft.channel === "email";
  const phone = email ? draft.phone.trim() : "";
  const errors = {};
  if (!building && !vehicle) errors.vehicle = "Add the year, make and model";
  if (phone && phone.replace(/\D/g, "").length < 10) errors.phone = "Add a 10-digit number or leave it blank";

  const service = lines.length ? "" : category?.label;
  const summary = requestMessage({ ...draft, lines, service, vehicle, phone }, catalogue);
  const subject = building ? "Window film for a home or business" : vehicle;
  return {
    building, hasWindows: lines.some(isBuildingFilm), errors, summary,
    href: email ? mailWith(`${draft.requestAppointment ? "Appointment" : "Quote"} request: ${subject}`, summary) : smsWith(summary),
  };
}

// A photo from a service page is about that service. Keep the full estimate intact.
export function photoMessage({ lines, vehicle, category }, catalogue) {
  const relevant = category ? lines.filter(line => line.category === category.id) : lines;
  if (relevant.length) return requestMessage({ lines: relevant, vehicle }, catalogue);
  const topic = category ? ` for ${category.label.toLowerCase()}` : "";
  return `Hi Carlos, I'd like a quote${topic}.${vehicle?.trim() ? ` I drive a ${vehicle.trim()}.` : ""}`;
}
