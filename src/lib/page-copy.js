import { BUSINESS } from "./contact.js";
import { priceFor } from "./site-book.js";

export const HERO = {
  lines: ["The options", "you wish came", "standard."],
  intro: "Keep your car. Trade the cloth for heated leather, tint the glass or add remote start.",
  alt: "A split view compares the front seats and a silver sedan’s side windows and rear wheel.",
};

// Interactive H1 and lede copy shared with static fallback HTML so crawlers and visitors see matching headings.
export function serviceIntro(routeId) {
  switch (routeId) {
    case "leather-seats":
      return {
        h1: `Factory-match leather for ${priceFor(2)}.`,
        lede: `Keep your original seat pattern in Alea Italian leather, or choose a custom stitch. Add heat to both front seats for ${priceFor(5)}.`,
      };
    case "window-tint":
      return {
        h1: `Full window tint from ${priceFor(10)}.`,
        lede: `Side and rear windows in Global Express film. ${priceFor(10)} for a sedan or ${priceFor(11)} for an SUV.`,
      };
    case "paint-protection":
      return {
        h1: `XPEL paint protection from ${priceFor(16)}.`,
        lede: `Partial front film covers the leading edge of the hood and fenders, mirrors, door edges and door cups. Full hood and fenders start at ${priceFor("full")}.`,
      };
    case "electronics":
      return {
        h1: "Radios, screens and remote start.",
        lede: `Radio upgrades start at ${priceFor(19)}. An alarm with remote start costs ${priceFor(21)}. We install both in ${BUSINESS.city}.`,
      };
    case "convertible-tops":
      return {
        h1: `A new convertible top from ${priceFor(9)}.`,
        lede: "We use the original factory pattern to match your top. Send Carlos a photo to check the fit for your convertible.",
      };
    default:
      return null;
  }
}
