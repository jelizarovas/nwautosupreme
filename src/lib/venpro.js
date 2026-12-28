import { isInquiry, requestLead } from "./quote-details.js";
import { storefrontClient } from "./venpro-client.js";

const siteKey = import.meta.env?.VITE_VENPRO_SITE_KEY;
const endpoint = (import.meta.env?.DEV && import.meta.env.VITE_VENPRO_LOCAL_ENDPOINT)
  || "https://venpro.app/api/website/v1";
let connection;
const unavailable = "Couldn’t confirm delivery. Retry this request or use text or email.";

// Preserve the custom storefront's service identities, imagery and variant rules.
// Never guess by name, mix two price sources, or send an unpublished selection.
export function linkBook(raw, published) {
  const records = new Map(published.map(row => [row.code, row]));
  if (records.size !== published.length) throw new Error("Duplicate service code.");
  const book = JSON.parse(JSON.stringify(raw));
  function apply(code, price) {
    const record = records.get(code);
    if (!record?.id || !record.version || record.kind !== price.type ||
      (price.type === "quote" ? record.price !== null : !Number.isFinite(record.price) || record.price <= 0)) {
      throw new Error("Incomplete catalogue.");
    }
    price.amount = record.price;
  }
  for (const item of book.items) {
    if (!item.options?.length) apply(item.id, item.price);
    else {
      item.options.forEach((option, index) => apply(item.id + "-" + index, option.price));
      item.price.amount = item.options[0].price.amount;
    }
  }
  return { book, records };
}

export async function connectWebsite(raw) {
  connection = null;
  const client = storefrontClient(siteKey, endpoint);
  const published = await client.catalogue();
  const { book, records } = linkBook(raw, published.services);
  connection = { records, client };
  return book;
}

// Customers can fill in a draft while the price check is still in progress.
export const websiteEnabled = () => /^[a-f0-9]{48}$/.test(siteKey);
export const serviceVersion = id => connection?.records.get(id)?.version;

export function websitePayload({ requestId, lines, draft, category, contact, photos }, records) {
  const building = lines.length > 0 && lines.every(line => line.item === "item-15");
  const windowFilm = lines.some(line => line.item === "item-15");
  const notes = building ? "" : draft.notes.trim();
  return {
    requestId, contact, photos, requestAppointment: draft.requestAppointment,
    vehicle: building ? "" : draft.vehicle.trim(),
    // Services travel by ID. A category the customer only asked about leads the notes instead.
    notes: [requestLead(lines, category), notes].filter(Boolean).join("\n"),
    windowNotes: windowFilm ? draft.windowNotes.trim() : "",
    services: lines.filter(line => !isInquiry(line)).map(line => {
      const record = records.get(line.id);
      if (!record || record.price !== line.price) throw new Error("Review the current prices before sending.");
      const shade = id => id === "ask" ? "Not sure" : id + "%";
      const options = line.frontShade ? "Front sides " + shade(line.frontShade) + ", rear " + shade(line.rearShade) : "";
      return { id: record.id, version: record.version, options };
    }),
  };
}

export async function submitWebsiteRequest(input) {
  if (!connection) throw new Error(unavailable);
  const payload = websitePayload(input, connection.records);
  try {
    return await connection.client.submit(payload);
  } catch (error) {
    if (error?.code === "failed-precondition") {
      throw Object.assign(new Error("Prices or services changed. Review your estimate before sending again."), { code: error.code });
    }
    if (error?.code === "resource-exhausted") throw new Error("Please wait a few minutes before trying again, or use text or email.");
    if (error?.code === "invalid-argument") throw new Error("Check your contact details and photos, then try again.");
    throw new Error(unavailable);
  }
}
