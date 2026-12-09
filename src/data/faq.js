// Questions customers ask, answered with the Price Book's numbers. Shared by the page and
// the FAQPage structured data. `topics` picks which service pages show each one.
export const FAQ = [
  {
    q: "What window tint film do you install, and what is the warranty?",
    a: "We install Global Express metalized film with a lifetime warranty, in 5%, 15%, 20%, 35% and 50% shades. Full tint is $399 for a sedan and $499 for an SUV.",
    topics: ["home", "window-tint"],
  },
  {
    q: "What tint is legal in Washington?",
    a: "Washington requires front side windows to let in more than 24% of light. 35% keeps you legal up front. Ask our shop about rear glass on your vehicle.",
    topics: ["home", "window-tint"],
  },
  {
    q: "How do Alea heated seats work, and are they covered?",
    a: "Alea heated seats use fast-heating carbon-fiber elements installed cleanly under your upholstery. Front heated seats are $699 with a 3-year or 36,000-mile warranty, and rear heated seats start at $999.",
    topics: ["home", "leather-seats"],
  },
  {
    q: "What is the difference between factory-match and custom Alea leather?",
    a: "Factory-match Alea leather ($1,499) follows your original factory seat pattern. Custom designs like diamond stitch or contrast piping start at $2,199, and OEM front seat covers start at $1,195.",
    topics: ["home", "leather-seats"],
  },
  {
    q: "Can you fix a torn seat?",
    a: "Yes. Vinyl and leather repair, including foam, starts at $399. Text a photo for a free estimate.",
    topics: ["leather-seats"],
  },
  {
    q: "What does XPEL paint protection film cover?",
    a: "Partial front coverage starts at $799 to protect high-impact zones. Full hood and full fenders starts at $1,295.",
    topics: ["home", "paint-protection"],
  },
  {
    q: "Which radio brands do you install?",
    a: "Kenwood, JVC, Boss, AudioControl and more. Radio replacement starts at $699.",
    topics: ["electronics"],
  },
  {
    q: "Do you replace convertible tops?",
    a: "Yes, for all makes, models and years, cut from factory-original patterns. Tops start at $3,499.",
    topics: ["convertible-tops"],
  },
  {
    q: "Where are you located, and how do I book?",
    a: "We are in Renton, WA and serve Greater Seattle. Call or text us at (425) 919-9472, or email nwautosupreme@gmail.com with a photo of your vehicle.",
    topics: ["home", "contact", "electronics", "convertible-tops", "paint-protection", "window-tint", "leather-seats"],
  },
];

export const faqFor = topic => FAQ.filter(entry => entry.topics.includes(topic));
