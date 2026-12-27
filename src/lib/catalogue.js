// The Price Book, bundled at build time with Vite-hashed photo URLs.
import { bundledBook, setPriceBook } from "./site-book.js";
import { connectWebsite } from "./venpro.js";
import { buildCatalogue } from "./catalogue-format.js";

const photos = import.meta.glob("../assets/catalogue/images/*.webp", { eager: true, query: "?url", import: "default" });

const build = book => buildCatalogue(book, file => photos["../assets/" + file] || null);
export let catalogue = build(bundledBook);
export const itemById = id => catalogue.items.find(item => item.id === id);
export const categoryById = id => catalogue.categories.find(category => category.id === id);

// No network dependency on first paint. Apply a complete published snapshot in
// one turn, then let React reconcile the existing page, estimate and open form.
export async function refreshCatalogue() {
  const key = import.meta.env.VITE_VENPRO_SITE_KEY;
  if (!key) return false;
  const book = await connectWebsite(bundledBook, key);
  if (book === bundledBook) return false;
  const next = build(book);
  setPriceBook(book);
  catalogue = next;
  return true;
}
