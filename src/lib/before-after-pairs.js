import { priceFor } from "./site-book.js";
import { LeatherStitchIcon, ShieldPpfIcon, WheelRimIcon, WindowTintIcon } from "../icons/automotive-icons.jsx";
import tintBefore from "../assets/studio/tint-before.webp";
import tintAfter from "../assets/studio/tint-after.webp";
import leatherBefore from "../assets/studio/leather-before.webp";
import leatherAfter from "../assets/studio/leather-after.webp";
import wheelBefore from "../assets/studio/wheel-before.webp";
import wheelAfter from "../assets/studio/wheel-after.webp";
import taillightBefore from "../assets/studio/taillight-before.webp";
import taillightAfter from "../assets/studio/taillight-after.webp";

// Pixel-aligned studio photo pairs. Same camera, same light: only the work changes.
export const PAIRS = [
  {
    id: "tint",
    label: "Window tint",
    icon: WindowTintIcon,
    before: { src: tintBefore, alt: "Silver sedan in a white studio with clear, untinted side windows" },
    after: { src: tintAfter, alt: "The same silver sedan with dark tinted side and rear windows" },
    get caption() { return `Full sedan in Global Express film. ${priceFor(10)}, lifetime warranty.`; },
  },
  {
    id: "leather",
    label: "Alea leather",
    icon: LeatherStitchIcon,
    before: { src: leatherBefore, alt: "Pickup front seats in worn gray cloth" },
    after: { src: leatherAfter, alt: "The same seats in black Alea leather with diamond stitching" },
    get caption() { return `Gray cloth to black Alea diamond stitch. From ${priceFor(1)}.`; },
    shortCaption: "Custom diamond example.",
  },
  {
    id: "wheels",
    label: "Wheels",
    icon: WheelRimIcon,
    before: { src: wheelBefore, alt: "White coupe front wheel in factory silver" },
    after: { src: wheelAfter, alt: "The same wheel refinished in gloss black" },
    get caption() { return `Factory silver to gloss black. ${priceFor(18)} for the set.`; },
    shortCaption: "Factory silver to gloss black.",
  },
  {
    id: "taillights",
    label: "Tail lights",
    icon: ShieldPpfIcon,
    before: { src: taillightBefore, alt: "White coupe rear quarter with stock red tail light" },
    after: { src: taillightAfter, alt: "The same tail light wrapped in glossy XPEL smoked film" },
    get caption() { return `Stock red to XPEL smoked film. ${priceFor(17)}.`; },
    shortCaption: "Stock red to XPEL smoked film.",
  },
];
