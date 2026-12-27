import raw from "../assets/catalogue.json" with { type: "json" };
export const bundledBook = raw;
let current = raw;
export function setPriceBook(book) {
  current = book;
}
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 });
export function priceFor(sn) {
  const item = current.items.find(row => row.sn === (sn === "full" ? 16 : sn));
  return usd.format(sn === "full" ? item.options[1].price.amount : item.price.amount);
}
