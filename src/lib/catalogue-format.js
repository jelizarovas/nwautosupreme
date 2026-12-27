// Pure helpers that turn the transcribed Price Book (src/assets/catalogue.json) into
// clean display data. No DOM or bundler access, so they run in Node tests as well as the browser.
// catalogue.json keeps the print wording and typos as transcribed; the UI shows the
// curated copy below, which keeps the same facts, prices and warranties.

export const CATEGORY_META = [
  { id: "seats-upholstery", label: "Seats & upholstery", route: "/services/leather-seats", blurb: "Alea Italian leather, heated seats, repairs and custom interiors." },
  { id: "window-tint", label: "Window tint", route: "/services/window-tint", blurb: "Auto tint with a lifetime warranty. Film for homes and businesses." },
  { id: "paint-protection-styling", label: "Paint protection & styling", route: "/services/paint-protection", blurb: "XPEL film, smoked tail lights and gloss black wheels." },
  { id: "electronics", label: "Electronics", route: "/services/electronics", blurb: "Radios, headrest screens, alarms and remote start." },
  { id: "convertible-tops", label: "Convertible tops", route: "/services/convertible-tops", blurb: "Replacement tops cut from factory-original patterns." },
  { id: "accessories", label: "Accessories", route: "/contact", blurb: "Truck and car accessories, ordered to fit." },
];

const TINT_COPY = "Global Express metalized film helps reduce heat and comes with a lifetime warranty.";
const ALEA_COPY = "Alea uses top-grain Italian leather. You can upgrade from cloth seats, too.";

// Curated display copy, keyed by catalogue item id. Titles are sentence case; brand names keep their capitals.
export const DISPLAY = {
  "item-01": { title: "Alea custom leather", variant: "Diamond stitch and custom designs", summary: "Your design, stitched in Italian leather.", description: "Alea leather replacement seat covers in custom designs such as diamond stitching. " + ALEA_COPY, focus: "center 38%" },
  "item-02": { title: "Alea factory-match leather", variant: "Matches your factory pattern", summary: "Leather that looks like it left the factory that way.", description: "Alea leather replacement seat covers that match your vehicle's factory design. " + ALEA_COPY, focus: "center 45%" },
  "item-03": { title: "OEM seat cover replacement", variant: "Both front seats", summary: "Factory-style covers for both front seats.", description: "OEM replacement seat covers for the two front seats." },
  "item-04": { title: "Seat and foam repair", variant: "Vinyl and leather", summary: "Rips, tears and flat foam fixed. Free estimate.", description: "Got a rip or damaged foam? Send a photo for a free estimate on vinyl and leather seat repair.", focus: "center 60%" },
  "item-05": { title: "Alea heated seats", variant: "Both front seats", summary: "Carbon-fiber heat in both front seats.", description: "Alea heated seat elements for the two front seats. Dense-weave carbon fiber heats up faster. 3-year or 36,000-mile warranty.", focus: "center 55%" },
  "item-06": { title: "Alea rear heated seats", variant: "Rear seats", summary: "Heat for the back row too.", description: "Rear heated seats for your vehicle. Price depends on the seat layout.", focus: "center 55%" },
  "item-07": { title: "Old-school custom interior", variant: "GM, Ford and Mopar classics", summary: "Full classic interiors: seats, door panels, headliner, carpet.", description: "Custom interiors for GM, Ford and Mopar classics. Door panels, headliners, carpet and more." },
  "item-08": { title: "Golf cart, motorcycle and jet ski seats", variant: "Specialty upholstery", summary: "Custom seats for your cart, bike or watercraft.", description: "Custom seats made at NW Auto Supreme for golf carts, motorcycles and jet skis." },
  "item-09": { title: "Convertible top replacement", variant: "All makes, models and years", summary: "New tops cut from factory-original patterns.", description: "Replacement convertible tops and accessories for all makes, models and years, made from factory-original patterns." },
  "item-10": { title: "Full window tint, sedan", variant: "Global Express film", summary: "Every side and rear window. Lifetime warranty.", description: TINT_COPY + " Shades: 5%, 15%, 20%, 35% and 50%." },
  "item-11": { title: "Full window tint, SUV", variant: "Global Express film", summary: "Every side and rear window. Lifetime warranty.", description: TINT_COPY + " Shades: 5%, 15%, 20%, 35% and 50%." },
  "item-12": { title: "Front side window tint", variant: "Driver and passenger windows", summary: "Tint for the two front side windows only.", description: "Tint for the driver and passenger windows. " + TINT_COPY + " Shades: 5%, 15%, 20%, 35% and 50%." },
  "item-13": { title: "Windshield sun visor strip", variant: "Global Window Films", summary: "A strip across the top of the windshield. Less glare.", description: "A Global Window Films strip across the top of the windshield to cut sun glare." },
  "item-14": { title: "Window tint removal", variant: "Old or damaged film", summary: "Purple, bubbled film removed clean.", description: "Old tint bubbling, purple or hard to see through? We strip it clean. Price depends on the windows." },
  "item-15": { title: "Commercial and residential film", variant: "Homes and businesses", summary: "Mirror, frosted and security film. Priced per square foot.", description: "Window film for homes and businesses: mirror, frosted, and safety and security films. Priced by the square foot." },
  "item-16": { title: "XPEL paint protection film", variant: "Front-end protection", summary: "Clear film to help protect the paint from stone chips.", description: "Partial coverage includes the front half of the hood and fenders, mirrors, door edges and door cups. Full hood and full fenders start at $1,295." },
  "item-17": { title: "XPEL smoked tail lights", variant: "Gloss smoke film", summary: "A high-gloss smoked look, no paint.", description: "XPEL gloss smoke film gives tail lights a deep, painted look." },
  "item-18": { title: "Wheel paint", variant: "Gloss black or custom color", summary: "All four wheels in gloss black or your color.", description: "Wheel painting in gloss black or the color you pick." },
  "item-19": { title: "Radio replacement", variant: "Kenwood, JVC, Boss, AudioControl", summary: "Head units from the brands installers trust.", description: "Radio replacement with Kenwood, JVC, Boss, AudioControl and more." },
  "item-20": { title: "Headrest entertainment", variant: "Soundstream 9\" screens", summary: "Two 9\" Soundstream screens for the back seat.", description: "Universal Soundstream 9\" headrest entertainment systems." },
  "item-21": { title: "Security alarm and remote start", variant: "Alarm and remote-start systems", summary: "Lock it down. Warm it up from inside.", description: "Security alarm systems and remote starters, installed and tested." },
  "item-22": { title: "Truck and car accessories", variant: "Ordered to fit", summary: "Nerf bars, grilles, bed covers, LED lights and more.", description: "Accessories ordered to fit your vehicle: nerf bars, custom grilles, bed covers, mud flaps, rain guards, floor mats, toolboxes, winches, LED lights and more." },
};

// Items whose catalogue photo is a generic stock collage rather than shop work.
export const HIDE_IMAGE = new Set(["item-22"]);

// Fixes for print typos, used for any text without curated copy.
const TYPO_FIXES = [
  [/\bmenalized\b/gi, "metalized"],
  [/\bFactor original\b/gi, "factory-original"],
  [/\bExpel\b/g, "XPEL"],
  [/\bXpel\b/g, "XPEL"],
  [/\bElectronicsns\b/gi, "Electronics"],
  [/\bVechiles\b/gi, "vehicles"],
  [/\bfloor matts\b/gi, "floor mats"],
];
// The em dash (U+2014) never appears in site copy; print text with one gets a comma.
const EM_DASH = new RegExp(String.raw`\s*` + String.fromCharCode(0x2014) + String.raw`\s*`, "g");
export function cleanText(value) {
  let text = String(value ?? "");
  for (const [pattern, replacement] of TYPO_FIXES) text = text.replace(pattern, replacement);
  return text.replace(EM_DASH, ", ").replace(/\s+/g, " ").replace(/\.{2,}/g, ".").trim();
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 });
export const money = amount => usd.format(amount);

export function formatPrice(price) {
  if (!price || price.type === "quote" || price.amount == null) return { label: "Custom quote", short: "Quote", kind: "quote", amount: null };
  const value = usd.format(price.amount);
  if (price.type === "starting") return { label: "From " + value, short: value + "+", kind: "starting", amount: price.amount };
  return { label: value, short: value, kind: "fixed", amount: price.amount };
}

const UNIT_LABELS = { Kit: "Full kit", "2": "Pair of seats", Full: "Full vehicle", "1": "Single", Set: "Full set", Repair: "Per repair", "Sqft.": "Per sq ft" };
export function unitLabel(quantity, id) {
  if (quantity == null) return "";
  if (quantity === "2" && id === "item-12") return "2 windows";
  if (quantity === "1" && id === "item-13") return "Windshield strip";
  if (quantity === "1" && id === "item-19") return "Single unit";
  return UNIT_LABELS[quantity] || cleanText(quantity);
}

function cleanBrand(brand) {
  if (/^Global Window Films/.test(brand)) return "Global Window Films";
  if (brand === "Alea") return "Alea Leather";
  return brand;
}

function specList(item) {
  const specs = [];
  const s = item.specs || {};
  if (s.film) specs.push(["Film", s.film === "Metalized" ? "Metalized (Global Express)" : s.film]);
  if (s.shades) specs.push(["Shades", s.shades.join(" · ")]);
  if (s.windows) specs.push(["Windows", s.windows]);
  if (s.position) specs.push(["Fit", s.position]);
  if (s.element) specs.push(["Element", "Carbon fiber, dense weave"]);
  if (s.makes) specs.push(["Makes", s.makes.join(" · ")]);
  if (s.alsoAvailable) specs.push(["Also available", s.alsoAvailable.join(" · ")]);
  if (s.applications) specs.push(["Made for", s.applications.join(" · ")]);
  if (s.screen) specs.push(["Screen", s.screen.replace(" in", '"')]);
  if (s.fit) specs.push(["Fit", s.fit]);
  if (s.films) specs.push(["Films", s.films.join(" · ")]);
  if (s.unit) specs.push(["Priced", "Per square foot"]);
  if (s.accessories) specs.push(["Popular", s.accessories.join(" · ")]);
  return specs.map(([label, value]) => ({ label, value: cleanText(value) }));
}

function optionList(item) {
  // The Price Book's price column ("Starting @ $799") and its description ("partial starting
  // at $749") disagree for item 16. The site follows the price column ($799 partial front).
  return (item.options || []).map(option => ({
    name: option.name === "Partial" ? "Partial front" : cleanText(option.name),
    covers: (option.covers || []).map(cleanText).join(", "),
    price: option.name === "Partial" ? formatPrice(item.price).label : formatPrice(option.price).label,
    amount: option.name === "Partial" ? item.price.amount : option.price?.amount ?? null,
  }));
}

export function normalizeItem(item) {
  const display = DISPLAY[item.id] || {};
  const category = CATEGORY_META.find(c => c.id === item.category);
  const image = HIDE_IMAGE.has(item.id) ? null : item.images?.[0];
  const ratio = image ? image.width / image.height : 1;
  const title = display.title || cleanText(item.name);
  return {
    id: item.id,
    sn: item.sn,
    category: item.category,
    categoryLabel: category?.label || item.category,
    route: category?.route || "/price-book",
    title,
    variant: display.variant || cleanText(item.variant || ""),
    summary: display.summary || cleanText(item.description),
    description: item.id === "item-16" ? display.description.replace("$1,295", () => money(item.options[1].price.amount))
      : display.description || cleanText(item.description),
    price: formatPrice(item.price),
    unit: item.id === "item-16" ? "Partial front" : unitLabel(item.quantity, item.id),
    warranty: item.warranty ? (/lifetime/i.test(item.warranty) ? "Lifetime warranty" : "3-yr / 36,000-mi warranty") : "",
    brands: [...new Set((item.brands || []).map(cleanBrand))],
    specs: specList(item),
    options: optionList(item),
    page: item.page,
    image: image ? {
      file: image.src,
      alt: image.alt,
      width: image.width,
      height: image.height,
      // Very wide or very tall scans are framed whole instead of cropped hard.
      fit: ratio > 1.6 || ratio < 0.6 ? "contain" : "cover",
      focus: display.focus || "center",
    } : null,
    quoteLabel: title,
  };
}

export function buildCatalogue(raw, resolveImage = file => "/assets/" + file) {
  const items = raw.items.map(normalizeItem).map(item => item.image ? { ...item, image: { ...item.image, src: resolveImage(item.image.file) } } : item);
  const categories = CATEGORY_META.map(meta => {
    const list = items.filter(item => item.category === meta.id);
    return { ...meta, count: list.length, items: list };
  }).filter(category => category.count > 0);
  return { items, categories, business: raw.business };
}

// Maps an item id, a category id, or a visible service label to the quote form's option value.
export function resolveService(key, catalogue) {
  if (!key) return "";
  const item = catalogue.items.find(entry => entry.id === key || entry.quoteLabel === key);
  if (item) return item.quoteLabel;
  const category = catalogue.categories.find(entry => entry.id === key || entry.label === key);
  if (category) return category.label;
  return "";
}

export function priceLabelFor(id, catalogue) {
  return catalogue.items.find(item => item.id === id)?.price.label ?? null;
}

export function amountFor(id, catalogue) {
  return catalogue.items.find(item => item.id === id)?.price.amount ?? null;
}
