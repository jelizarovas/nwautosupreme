// Page blocks shared by several routes: FAQ, the quote band, the guarantee folio, the brand ticker.
import * as React from "react";
import { Button, cn } from "@jel/ui";
import { Link } from "../lib/router.jsx";
import { BUSINESS, SMS, TEL } from "../lib/contact.js";
import { useQuote } from "../lib/quote.jsx";
import { catalogue } from "../lib/catalogue.js";
import { faqFor } from "../data/faq.js";
import { SectionHead } from "./ui.jsx";
import { ChevronRightIcon, MessageIcon, PhoneIcon } from "../icons/automotive-icons.jsx";

export function Faq({ topic, title = "Questions", className }) {
  const entries = faqFor(topic);
  if (!entries.length) return null;
  return (
    <section aria-labelledby={`faq-${topic}`} className={className}>
      <div className="wrap grid gap-10 py-16 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.65fr)] lg:gap-16 lg:py-24">
        <div className="flex flex-col items-start gap-5 lg:sticky lg:top-28 lg:self-start">
          <SectionHead
            id={`faq-${topic}`}
            title={title}
            lede="Have a specific vehicle or custom request? Send a photo or call our Renton shop."
          />
          <Button as="a" href={TEL} icon={PhoneIcon} label={`Call ${BUSINESS.phone}`} emphasis="soft" tone="neutral" size="md" className="rounded-full" />
        </div>
        <div className="faq divide-y divide-border/70 border-y border-border/70">
          {entries.map(entry => (
            <details key={entry.q} className="group py-5">
              <summary className="flex items-center justify-between gap-6 text-lg font-semibold text-foreground transition-colors hover:text-accent-ink">
                {entry.q}
                <ChevronRightIcon size={20} className="faq-chevron shrink-0 text-muted-foreground transition-transform" aria-hidden="true" />
              </summary>
              <p className="m-0 mt-3 max-w-[46rem] text-base leading-relaxed text-ink-soft">{entry.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CallBand({ title = "Get a quote" }) {
  const { openQuote } = useQuote();
  return (
    <section aria-labelledby="call-band-title" className="studio-dark">
      <div className="wrap flex flex-wrap items-center justify-between gap-8 py-16 lg:py-20">
        <SectionHead id="call-band-title" title={title} />
        <div className="flex flex-wrap gap-3">
          <Button label="Get a quote" emphasis="solid" size="lg" className="rounded-full" onPress={() => openQuote()} />
          <Button as="a" href={TEL} icon={PhoneIcon} label={`Call ${BUSINESS.phone}`} emphasis="soft" tone="neutral" size="lg" className="rounded-full" />
          <Button as="a" href={SMS} icon={MessageIcon} label="Text a photo" emphasis="quiet" showLabel size="lg" className="rounded-full" />
        </div>
      </div>
    </section>
  );
}

const PROMISES = [
  {
    id: "tint",
    index: "01",
    stat: "Lifetime",
    title: "Window tint warranty",
    body: "Covers every Global Express film installation against bubbling, peeling, or purple fade for as long as you own the vehicle.",
    action: { label: "Window tint", to: "/services/window-tint" },
  },
  {
    id: "heat",
    index: "02",
    stat: "3 yr / 36k",
    title: "Heated seat warranty",
    body: "Three years or 36,000 miles on Alea carbon-fiber heated seat elements, installed cleanly beneath factory or custom upholstery.",
    action: { label: "Leather and heat", to: "/services/leather-seats" },
  },
  {
    id: "book",
    index: "03",
    stat: String(catalogue.items.length),
    title: "Published services",
    body: "Every core installation and starting price is listed upfront in our price book so you know the numbers before you book.",
    action: { label: "Price book", to: "/price-book" },
  },
  {
    id: "visit",
    index: "04",
    stat: "Renton",
    title: "In-house local shop",
    body: "Installed in-house in Renton, WA for drivers across the Seattle area. Call or text a photo of your vehicle anytime.",
    action: { label: BUSINESS.phone, href: TEL },
  },
];

export function Promises({ className }) {
  return (
    <div className={cn("proof-grid", className)}>
      {PROMISES.map(entry => (
        <article key={entry.id} className="proof-cell">
          <div className="proof-top">
            <span className="proof-num" aria-hidden="true">{entry.index}</span>
            <strong className="proof-stat">{entry.stat}</strong>
          </div>
          <div className="proof-copy">
            <h3 className="proof-title">{entry.title}</h3>
            <p className="proof-body">{entry.body}</p>
          </div>
          {entry.action.to ? (
            <Link to={entry.action.to} className="proof-link">
              <span>{entry.action.label}</span>
              <ChevronRightIcon size={15} aria-hidden="true" />
            </Link>
          ) : (
            <a href={entry.action.href} className="proof-link">
              <PhoneIcon size={14} aria-hidden="true" />
              <span>{entry.action.label}</span>
            </a>
          )}
        </article>
      ))}
    </div>
  );
}

const BRANDS = ["Alea Leather", "Global Window Films", "XPEL", "Kenwood", "JVC", "Boss", "AudioControl", "Soundstream"];

// Full-bleed dark brand ticker with thick bold scrolling letters. Pauses on hover and offscreen; static under reduced motion.
export function BrandStrip() {
  const ref = React.useRef(null);
  const [paused, setPaused] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined" || !("IntersectionObserver" in window)) return undefined;
    const io = new IntersectionObserver(
      entries => setPaused(!entries[0]?.isIntersecting),
      { rootMargin: "100px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={ref} aria-label="Brands we install" className="brand-ribbon" data-paused={paused ? "" : undefined}>
      <div className="brand-ribbon-track">
        {[0, 1].map(copy => (
          <ul key={copy} aria-hidden={copy === 1 || undefined} className="brand-ribbon-list">
            {BRANDS.map(brand => (
              <li key={`${copy}-${brand}`} className="brand-ribbon-item">
                <span>{brand}</span>
                <span className="brand-ribbon-dot" aria-hidden="true" />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </section>
  );
}
