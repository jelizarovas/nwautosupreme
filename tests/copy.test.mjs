import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { buildCatalogue } from "../src/lib/catalogue-format.js";
import { ROUTES } from "../src/lib/routes.js";
import { FAQ } from "../src/data/faq.js";

const root = path.resolve(import.meta.dirname, "..");
async function files(dir, pattern) {
  const out = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await files(full, pattern));
    else if (pattern.test(entry.name)) out.push(full);
  }
  return out;
}
const raw = JSON.parse(await fs.readFile(path.join(root, "src/assets/catalogue.json"), "utf8"));
const sources = [
  ...await files(path.join(root, "src"), /\.(jsx?|css)$/),
  ...await files(path.join(root, "public"), /\.(txt|xml)$/),
  path.join(root, "index.html"),
];

test("no em dashes anywhere in the site's copy", async () => {
  for (const file of sources) assert.doesNotMatch(await fs.readFile(file, "utf8"), new RegExp(String.fromCharCode(0x2014)), path.relative(root, file));
});

test("no generic filler lines or retired placeholders", async () => {
  const text = (await Promise.all(sources.map(f => fs.readFile(f, "utf8")))).join("\n");
  for (const filler of [/Craftsmanship you can count on/i, /Protection that lasts/i, /Factory-fresh interiors/i, /review-card|Jamie L\.|info@nwautosupreme/]) assert.doesNotMatch(text, filler);
});

// Sentence case: after the first word, capitals only for brands, places and acronyms.
const PROPER = /^(Alea|XPEL|Global|Express|Window|Films|Italian|OEM|GM|Ford|Mopar|SUV|WA|Renton|Seattle|Greater|Carlos|Linares|NW|Auto|Supreme|Kenwood|JVC|Boss|AudioControl|Soundstream|Washington|FAQ|PPF|VLT|I)$/;
const sentenceCase = heading => heading.replace(/[^\w\s'-]/g, " ").split(/\s+/).filter(Boolean).slice(1).every(word => !/^[A-Z]/.test(word) || PROPER.test(word) || /^\d/.test(word));

test("headings and labels are sentence case", () => {
  const catalogue = buildCatalogue(raw);
  const headings = [...catalogue.items.map(i => i.title), ...catalogue.categories.map(c => c.label), ...ROUTES.map(r => r.label), ...FAQ.map(f => f.q)];
  for (const heading of headings) assert.ok(sentenceCase(heading), heading);
});

test("the shop's direct contact details are wired through", async () => {
  const contact = await fs.readFile(path.join(root, "src/lib/contact.js"), "utf8");
  assert.match(contact, /Carlos Linares/);
  assert.match(contact, /\(425\) 919-9472/);
  assert.match(contact, /\+14259199472/);
  assert.match(contact, /nwautosupreme@gmail\.com/);
});

test("M3 cleanup: retired helper copy, motion and duplicate primaries stay gone", async () => {
  const text = (await Promise.all(sources.map(f => fs.readFile(f, "utf8")))).join("\n");
  for (const retired of [/Three fields/, /Drag the line/, /marquee/, /Tap a shade to preview/, /The prices are still here/, /label=\{`\+ /, /Serving Greater Seattle/]) assert.doesNotMatch(text, retired);
  const footer = await fs.readFile(path.join(root, "src/components/SiteFooter.jsx"), "utf8");
  assert.doesNotMatch(footer, /<Button\b/, "footer contact is plain links");
  const dialog = await fs.readFile(path.join(root, "src/components/QuoteDialog.jsx"), "utf8");
  assert.doesNotMatch(dialog, /href=\{TEL\}/, "no Call button competing with the quote submit");
});
