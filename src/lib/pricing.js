// Pure price math for the interactive tools. Every dollar figure comes from the Price Book
// (catalogue.json) by item id, so a price change there flows into the tools and the tests.
import { amountFor, money } from "./catalogue-format.js";

// ---------- Window tint ----------
// VLT: visible light transmission, the share of light the film lets through.
// WA law: front side glass must let in more than 24% of light, so 35% and 50% are front legal.
export const TINT_SHADES = [
  { id: "5", vlt: 5, label: "5%", name: "Limo" },
  { id: "15", vlt: 15, label: "15%", name: "Dark" },
  { id: "20", vlt: 20, label: "20%", name: "Private" },
  { id: "35", vlt: 35, label: "35% (WA front legal)", short: "35%", name: "Medium" },
  { id: "50", vlt: 50, label: "50%", name: "Light" },
];

export const TINT_VEHICLES = [
  { id: "sedan", label: "Sedan", item: "item-10" },
  { id: "suv", label: "SUV", item: "item-11" },
];

const HEAT_LEVELS = [
  [15, "Maximum"],
  [25, "Very high"],
  [40, "High"],
  [101, "Strong"],
];

export function tintQuote(catalogue, { shade = "35", vehicle = "sedan" } = {}) {
  const s = TINT_SHADES.find(entry => entry.id === shade) || TINT_SHADES[3];
  const v = TINT_VEHICLES.find(entry => entry.id === vehicle) || TINT_VEHICLES[0];
  const price = amountFor(v.item, catalogue);
  return {
    shade: s,
    vehicle: v,
    price,
    vlt: s.vlt,
    glareCut: 100 - s.vlt,
    heat: HEAT_LEVELS.find(([max]) => s.vlt < max)[1],
    // How dark the glass reads in the photo: 5% is near black, 50% is a light smoke.
    darkness: Math.round((0.97 - (s.vlt / 100) * 1.1) * 100) / 100,
    frontLegal: s.vlt > 24,
    item: v.item,
    service: v.id === "suv" ? "Full window tint, SUV" : "Full window tint, sedan",
    notes: `Shade: ${s.short || s.label}. Vehicle: ${v.label}. Price Book: ${money(price)} with lifetime warranty.`,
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

export function leatherQuote(catalogue, { tier = "diamond", addons = [] } = {}) {
  const t = LEATHER_TIERS.find(entry => entry.id === tier) || LEATHER_TIERS[0];
  const picked = HEAT_ADDONS.filter(entry => addons.includes(entry.id));
  const lines = [t, ...picked].map(entry => ({ ...entry, price: amountFor(entry.item, catalogue) }));
  const total = lines.reduce((sum, line) => sum + line.price, 0);
  const from = lines.some(line => line.from);
  return {
    tier: t,
    lines,
    total,
    from,
    heated: picked.length > 0,
    service: picked.length ? "Alea heated seats" : (t.id === "oem" ? "OEM seat cover replacement" : t.id === "factory" ? "Alea factory-match leather" : "Alea custom leather"),
    notes: lines.map(line => `${line.label}: ${line.from ? "from " : ""}${money(line.price)}`).join(". ") + `. Estimate: ${from ? "from " : ""}${money(total)}.`,
  };
}

// ---------- XPEL paint protection and styling ----------
export const PPF_COVERAGE = [
  { id: "partial", label: "Partial front", item: "item-16", covers: "Front of hood, fenders, mirrors, door edges, door cups" },
  { id: "full", label: "Full hood & fenders", item: "item-16", option: 1, covers: "Full hood and full fenders" },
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
