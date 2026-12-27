// Pure price math for the interactive tools. Every dollar figure comes from the Price Book
// (catalogue.json) by item id, so a price change there flows into the tools and the tests.
import { amountFor, money, resolveService } from "./catalogue-format.js";

// ---------- Window tint ----------
// VLT: visible light transmission, the share of light the film lets through.
export const TINT_SHADES = [5, 15, 20, 35, 50].map(vlt => ({
  id: String(vlt),
  vlt,
  label: `${vlt}%`,
  darkness: Math.round(97 - vlt * 1.1) / 100,
}));
export const TINT_UNDECIDED = { id: "ask", label: "Not sure", darkness: 0 };

export const TINT_VEHICLES = [
  { id: "sedan", label: "Sedan", item: "item-10" },
  { id: "suv", label: "SUV", item: "item-11" },
];

function tintShade(id) {
  return TINT_SHADES.find(entry => entry.id === id) ?? TINT_UNDECIDED;
}

export function tintQuote(catalogue, { shade, frontShade = shade, rearShade = shade, vehicle = "sedan" } = {}) {
  const front = tintShade(frontShade);
  const rear = tintShade(rearShade);
  const option = TINT_VEHICLES.find(entry => entry.id === vehicle) ?? TINT_VEHICLES[0];
  const price = amountFor(option.item, catalogue);
  return {
    front,
    rear,
    vehicle: option,
    price,
    item: option.item,
    service: resolveService(option.item, catalogue),
    notes: `Vehicle: ${option.label}. Front side windows: ${front.label}. Rear windows: ${rear.label}. Price Book: ${money(price)}.`,
  };
}

// ---------- Alea leather and heated seats ----------
export const LEATHER_TIERS = [
  { id: "diamond", label: "Custom diamond stitch", item: "item-01", from: true },
  { id: "factory", label: "Factory match", item: "item-02", from: false },
  { id: "oem", label: "OEM front covers", item: "item-03", from: true },
];

export const HEAT_ADDONS = [
  { id: "front", label: "Front heated seats", item: "item-05", from: false },
  { id: "rear", label: "Rear heated seats", item: "item-06", from: true },
];

export function leatherQuote(catalogue, { tier = "factory", addons = [] } = {}) {
  const selectedTier = tier === "existing" ? null : LEATHER_TIERS.find(entry => entry.id === tier) ?? LEATHER_TIERS.find(entry => entry.id === "factory");
  const picked = HEAT_ADDONS.filter(entry => addons.includes(entry.id));
  const lines = [selectedTier, ...picked].filter(Boolean).map(entry => ({ ...entry, price: amountFor(entry.item, catalogue) }));
  const total = lines.reduce((sum, line) => sum + line.price, 0);
  const from = lines.some(line => line.from);
  return {
    tier: selectedTier,
    lines,
    total,
    from,
    heated: picked.length > 0,
    service: resolveService(lines[0]?.item, catalogue),
    notes: lines.map(line => `${line.label}: ${line.from ? "from " : ""}${money(line.price)}`).join(". ") + `. Estimate: ${from ? "from " : ""}${money(total)}.`,
  };
}

// ---------- XPEL paint protection and styling ----------
export const PPF_COVERAGE = [
  { id: "partial", label: "Partial front", item: "item-16", covers: "Half the hood and fenders, plus mirrors, door edges and door cups." },
  { id: "full", label: "Full hood & fenders", item: "item-16", option: 1, covers: "Film extends to the back edge of the hood and covers both front fenders." },
];

export const STYLING_ADDONS = [
  { id: "tails", label: "Smoked tail lights", item: "item-17", from: true },
  { id: "wheels", label: "Gloss black wheel paint", item: "item-18", from: false },
];

export function ppfQuote(catalogue, { coverage = "partial", addons = [] } = {}) {
  const c = PPF_COVERAGE.find(entry => entry.id === coverage) || PPF_COVERAGE[0];
  // Full hood & fenders is the Price Book's second XPEL option ($1,295).
  const base = c.option != null ? catalogue.items.find(item => item.id === c.item).options[c.option].amount : amountFor(c.item, catalogue);
  const picked = STYLING_ADDONS.filter(entry => addons.includes(entry.id));
  const lines = [{ ...c, from: true, price: base }, ...picked.map(entry => ({ ...entry, price: amountFor(entry.item, catalogue) }))];
  const total = lines.reduce((sum, line) => sum + line.price, 0);
  return {
    coverage: c,
    lines,
    total,
    from: true,
    service: "XPEL paint protection film",
    notes: lines.map(line => `${line.label}: ${line.from ? "from " : ""}${money(line.price)}`).join(". ") + `. Estimate: from ${money(total)}.`,
  };
}
