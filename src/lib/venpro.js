// The public VenPro frame owns App Check. No staff identity, Firebase keys or
// customer data are passed through URLs. Each reply uses a private MessagePort.
let connection;
const unavailable = "Couldn’t confirm delivery. Retry this request or use text or email.";

function call(frame, target, action, payload, timeout = 24000) {
  return new Promise((resolve, reject) => {
    const { port1, port2 } = new MessageChannel();
    const timer = setTimeout(() => {
      port1.close();
      reject(new Error(unavailable));
    }, timeout);
    port1.onmessage = ({ data }) => {
      clearTimeout(timer);
      port1.close();
      if (data?.result) resolve(data.result);
      else reject(new Error(data?.error || unavailable));
    };
    frame.contentWindow.postMessage({ type: "venpro.website.v1", action, payload }, target, [port2]);
  });
}

// Preserve the custom storefront's service identities, imagery and variant rules.
// Never guess by name, mix two price sources, or send an unpublished selection.
export function linkBook(raw, published) {
  const records = new Map(published.map(row => [row.code, row]));
  if (records.size !== published.length) throw new Error("Duplicate service code.");
  const book = structuredClone(raw);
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

export async function connectWebsite(raw, key) {
  if (!/^[a-f0-9]{48}$/.test(key)) return raw;
  const target = import.meta.env.DEV && import.meta.env.VITE_VENPRO_LOCAL_ORIGIN || "https://venpro.app";
  const frame = document.createElement("iframe");
  frame.hidden = true;
  frame.title = "Quote service";
  frame.src = target + "/website.html?bridge=1&site=" + key;
  try {
    const send = (action, payload, timeout) => call(frame, target, action, payload, timeout);
    const catalogue = await new Promise((resolve, reject) => {
      const timer = setTimeout(reject, 6500);
      frame.onload = () => send("catalogue", undefined, 6000).then(resolve, reject).finally(() => clearTimeout(timer));
      frame.onerror = reject;
      document.body.append(frame);
    });
    const { book, records } = linkBook(raw, catalogue.services);
    connection = { records, send };
    return book;
  } catch {
    frame.remove();
    return raw;
  }
}

export const websiteEnabled = () => Boolean(connection);

export function websitePayload({ requestId, lines, draft, category, contact, photos }, records) {
  const building = lines.length > 0 && lines.every(line => line.item === "item-15");
  const windowFilm = lines.some(line => line.item === "item-15");
  const notes = building ? "" : draft.notes.trim();
  return {
    requestId, contact, photos, requestAppointment: draft.requestAppointment,
    vehicle: building ? "" : draft.vehicle.trim(),
    notes: lines.length ? notes : [category?.label || "General quote request", notes].filter(Boolean).join("\n"),
    windowNotes: windowFilm ? draft.windowNotes.trim() : "",
    services: lines.map(line => {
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
  const result = await connection.send("request", websitePayload(input, connection.records));
  if (!/^WEB-[A-F0-9]{12}$/.test(result.reference)) throw new Error(unavailable);
  return { reference: result.reference };
}
