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
    a: "We tint the side and rear windows with Global Express film. The price is $399 for a sedan or $499 for an SUV, with a lifetime warranty. A windshield visor strip is separate.",
    topics: ["home", "window-tint"],
  },
  {
    q: "How do I choose a tint shade?",
    a: "A lower percentage means a darker film. Your existing glass affects the result, too. Ask us to check your vehicle and the Washington requirements for each window before you choose.",
    topics: ["home", "window-tint"],
  },
  {
    q: "Can you add heat to my seats?",
    a: "We fit Alea carbon-fiber heating elements under the upholstery. Both front seats cost $699 with a 3-year or 36,000-mile warranty. Rear seat heating starts at $999.",
    topics: ["home", "leather-seats"],
  },
  {
    q: "How does custom leather differ from factory match?",
    a: "Factory-match Alea leather follows the original seat pattern for $1,499. Custom designs, such as diamond stitching, start at $2,199. For just the two front seats, OEM replacement covers start at $1,195.",
    topics: ["home", "leather-seats"],
  },
  {
    q: "Can you fix a torn seat?",
    a: "Yes. Vinyl and leather repair, including foam, starts at $399. Text a photo for a free estimate.",
    topics: ["leather-seats"],
  },
  {
    q: "What does XPEL paint protection film cover?",
    a: "Partial coverage starts at $799 and includes the front half of the hood and fenders, mirrors, door edges and door cups. Coverage for the full hood and full fenders starts at $1,295.",
    topics: ["home", "paint-protection"],
  },
  {
    q: "Which radio brands do you install?",
    a: "Kenwood, JVC, Boss, AudioControl and more. Radio replacement starts at $699.",
    topics: ["home", "electronics"],
  },
  {
    q: "Do you replace convertible tops?",
    a: "Yes. Replacement tops start at $3,499 and follow the original factory pattern. Send your year, make and model so we can check fit.",
    topics: ["convertible-tops"],
  },
  {
    q: "How long will installation take?",
    a: "Timing depends on your vehicle and the work you choose. Ask for a time estimate with your quote so you can plan your drop-off and pickup.",
    topics: ["home", "contact"],
  },
  {
    q: "How do I book a visit?",
    a: "Call or text (425) 919-9472 to arrange a visit to our Renton shop. You can also email photos and vehicle details to nwautosupreme@gmail.com.",
    topics: ["home", "contact", "electronics", "convertible-tops", "paint-protection", "window-tint", "leather-seats"],
  },
];

export const faqFor = topic => FAQ.filter(entry => entry.topics.includes(topic));
