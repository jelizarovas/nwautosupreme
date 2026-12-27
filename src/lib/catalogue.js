// The Price Book, bundled at build time with Vite-hashed photo URLs.
import { bundledBook, setPriceBook } from "./site-book.js";
import { connectWebsite, websiteEnabled } from "./venpro.js";
import { buildCatalogue } from "./catalogue-format.js";

const photos = import.meta.glob("../assets/catalogue/images/*.webp", { eager: true, query: "?url", import: "default" });

const build = book => buildCatalogue(book, file => photos["../assets/" + file] || null);
export let catalogue = build(bundledBook);
export const itemById = id => catalogue.items.find(item => item.id === id);
export const categoryById = id => catalogue.categories.find(category => category.id === id);

// No network dependency on first paint. Apply a complete published snapshot in
// one turn, then let React reconcile the existing page, estimate and open form.
let pending;
let status = websiteEnabled() ? "checking" : "disabled";
const listeners = new Set();
export function subscribeCatalogue(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export const catalogueStatus = () => status;

export function refreshCatalogue() {
  if (!websiteEnabled()) return Promise.resolve(false);
  if (pending) return pending;
  status = "checking";
  pending = connectWebsite(bundledBook).then(book => {
    catalogue = build(book);
    setPriceBook(book);
    status = "ready";
    return true;
  }).catch(() => {
    status = "unavailable";
    return false;
  }).finally(() => {
    pending = null;
    listeners.forEach(listener => listener());
  });
  listeners.forEach(listener => listener());
  return pending;
}
