import { priceFor } from "../lib/site-book.js";
import { BUSINESS } from "../lib/contact.js";

// Questions customers ask, answered with the Price Book's numbers. Shared by the page and
// the FAQPage structured data. `topics` picks which service pages show each one.
export const FAQ = [
  {
    q: "Will the upgrade fit my car?",
    a: "Send the year, make, model and trim, along with the upgrade you want. For a radio or seat upgrade, a photo of your dash or seats helps us check the fit.",
    topics: ["home", "electronics", "leather-seats"],
  },
  {
    q: "What does a full tint include?",
    get a() { return `We tint the side and rear windows with Global Express film. The price is ${priceFor(10)} for a sedan or ${priceFor(11)} for an SUV, with a lifetime warranty. A windshield visor strip is separate (${priceFor(13)}).`; },
    topics: ["home", "window-tint"],
  },
  {
    q: "How do I choose a tint shade?",
    a: "Global Express film comes in 5%, 15%, 20%, 35% and 50%. A lower percentage means a darker film. Your existing glass affects the result, too. Ask us to check your vehicle and the Washington requirements for each window before you choose.",
    topics: ["home", "window-tint"],
  },
  {
    q: "Do you install window film in homes and businesses?",
    a: "Yes. We offer mirror, frosted and security film by the square foot as a custom quote. For an estimate, send a photo along with the number of windows and their approximate sizes.",
    topics: ["window-tint", "contact"],
  },
  {
    q: "Can you add heat to my seats?",
    get a() { return `We fit Alea carbon-fiber heating elements under the upholstery. Both front seats cost ${priceFor(5)} with a 3-year or 36,000-mile warranty. Rear seat heating starts at ${priceFor(6)}.`; },
    topics: ["home", "leather-seats"],
  },
  {
    q: "How does custom leather differ from factory match?",
    get a() { return `Factory-match Alea leather follows the original seat pattern for ${priceFor(2)}. Custom designs, such as diamond stitching, start at ${priceFor(1)}. For just the two front seats, OEM replacement covers start at ${priceFor(3)}.`; },
    topics: ["home", "leather-seats"],
  },
  {
    q: "Can you fix a torn seat?",
    get a() { return `Yes. Vinyl and leather repair, including foam, starts at ${priceFor(4)}. Text a photo for a free estimate.`; },
    topics: ["leather-seats"],
  },
  {
    q: "What does XPEL paint protection film cover?",
    get a() { return `Partial coverage starts at ${priceFor(16)} and includes the front half of the hood and fenders, mirrors, door edges and door cups. Coverage for the full hood and full fenders starts at ${priceFor("full")}.`; },
    topics: ["home", "paint-protection"],
  },
  {
    q: "Which radio brands do you install?",
    get a() { return `Kenwood, JVC, Boss, AudioControl and more. Radio replacement starts at ${priceFor(19)}.`; },
    topics: ["home", "electronics"],
  },
  {
    q: "Do you replace convertible tops?",
    get a() { return `Yes. Replacement tops start at ${priceFor(9)} and follow the original factory pattern. Send your year, make and model so we can check fit.`; },
    topics: ["convertible-tops"],
  },
  {
    q: "Which services require a custom quote?",
    a: "Of our 22 services, 20 have published fixed or starting prices. Two services are quoted by project: commercial and residential window film (priced per square foot) and truck and car accessories ordered to fit your vehicle.",
    topics: ["home", "contact"],
  },
  {
    q: "How long will installation take?",
    a: "Timing depends on your vehicle and the work you choose. Ask for a time estimate with your quote so you can plan your drop-off and pickup.",
    topics: ["home", "contact"],
  },
  {
    q: "Do I need an appointment?",
    a: `Yes. Our ${BUSINESS.city} shop is open by appointment only. Call or text Carlos at ${BUSINESS.phone} or email ${BUSINESS.email} to arrange a time. Please wait for confirmation before visiting.`,
    topics: ["home", "contact", "electronics", "convertible-tops", "paint-protection", "window-tint", "leather-seats"],
  },
];

export const faqFor = topic => FAQ.filter(entry => entry.topics.includes(topic));
