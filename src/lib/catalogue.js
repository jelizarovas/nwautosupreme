// The Price Book, bundled at build time with Vite-hashed photo URLs.
import raw from "../assets/catalogue.json";
import { buildCatalogue } from "./catalogue-format.js";

const photos = import.meta.glob("../assets/catalogue/images/*.webp", { eager: true, query: "?url", import: "default" });

export const catalogue = buildCatalogue(raw, file => photos["../assets/" + file] || null);
export const itemById = id => catalogue.items.find(item => item.id === id);
export const categoryById = id => catalogue.categories.find(category => category.id === id);
