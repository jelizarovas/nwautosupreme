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
    tab: "Tint",
    short: "Window tint",
    stat: "Lifetime",
    title: "Window tint warranty",
    body: "Covers every Global Express film installation against bubbling, peeling, or purple fade for as long as you own the vehicle.",
    action: { label: "Explore window tint", to: "/services/window-tint" },
  },
  {
    id: "heat",
    tab: "Heated seats",
    short: "Heated seats",
    stat: "3 yr / 36k",
    title: "Heated seat warranty",
    body: "3 years or 36,000 miles on Alea carbon-fiber heated seat elements, installed cleanly beneath your factory or custom upholstery.",
    action: { label: "Explore leather and heat", to: "/services/leather-seats" },
  },
  {
    id: "book",
    tab: "Price book",
    short: "Price book",
    stat: String(catalogue.items.length),
    title: "Published services",
    body: "Every core installation and starting price is published upfront in our price book so you know what to expect before you book.",
    action: { label: "Open price book", to: "/price-book" },
  },
  {
    id: "visit",
    tab: "Visit",
    short: "Local shop",
    stat: "Renton",
    title: "Local shop",
    body: "Installed in-house in Renton, WA for drivers across Renton and the Seattle area. Call or text a photo of your vehicle anytime.",
    action: { label: `Call ${BUSINESS.phone}`, href: TEL },
  },
];

export function Promises({ className }) {
  const [activeId, setActiveId] = React.useState(PROMISES[0].id);
  const tabRefs = React.useRef([]);
  const active = PROMISES.find(entry => entry.id === activeId) || PROMISES[0];

  const onTabKeyDown = (event, index) => {
    const dir =
      event.key === "ArrowDown" || event.key === "ArrowRight" ? 1
      : event.key === "ArrowUp" || event.key === "ArrowLeft" ? -1
      : 0;
    if (!dir) return;
    event.preventDefault();
    const next = (index + dir + PROMISES.length) % PROMISES.length;
    setActiveId(PROMISES[next].id);
    tabRefs.current[next]?.focus();
  };

  return (
    <div className={cn("glovebox-wrap", className)}>
      <div className="glovebox-shell">
        <div className="glovebox-mobile-tabs" role="tablist" aria-label="Warranty and shop commitments">
          {PROMISES.map((entry, index) => {
            const selected = entry.id === active.id;
            return (
              <button
                key={entry.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveId(entry.id)}
                onKeyDown={event => onTabKeyDown(event, index)}
                className="glovebox-mtab"
                data-active={selected ? "" : undefined}
              >
                {entry.tab}
              </button>
            );
          })}
        </div>

        <div className="glovebox-pages">
          <div className="glovebox-left">
            <div className="glovebox-kicker">
              <span className="glovebox-shop">NW Auto Supreme</span>
              <span className="glovebox-sub">Warranty &amp; shop information</span>
            </div>
            <dl className="glovebox-facts">
              <div className="glovebox-fact">
                <dt>Location</dt>
                <dd>Renton, WA</dd>
              </div>
              <div className="glovebox-fact">
                <dt>Call or text</dt>
                <dd><a href={TEL}>{BUSINESS.phone}</a></dd>
              </div>
              <div className="glovebox-fact">
                <dt>Email</dt>
                <dd><a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a></dd>
              </div>
              <div className="glovebox-fact">
                <dt>Materials</dt>
                <dd>Alea · Global · XPEL</dd>
              </div>
            </dl>
            <p className="glovebox-note">Installed in-house in Renton. Every warranty is backed directly by our shop.</p>
          </div>

          <div
            key={active.id}
            role="tabpanel"
            aria-label={active.title}
            className="glovebox-right"
          >
            <div className="glovebox-callout">
              <strong className="glovebox-stat">{active.stat}</strong>
              <span className="glovebox-title">{active.title}</span>
            </div>
            <p className="glovebox-body">{active.body}</p>
            {active.action.to ? (
              <Link to={active.action.to} className="glovebox-link">
                <span>{active.action.label}</span>
                <ChevronRightIcon size={16} aria-hidden="true" />
              </Link>
            ) : (
              <a href={active.action.href} className="glovebox-link">
                <PhoneIcon size={15} aria-hidden="true" />
                <span>{active.action.label}</span>
              </a>
            )}
          </div>
        </div>

        <div className="glovebox-tabs" role="tablist" aria-orientation="vertical" aria-label="Warranty and shop commitments">
          {PROMISES.map((entry, index) => {
            const selected = entry.id === active.id;
            return (
              <button
                key={entry.id}
                ref={el => { tabRefs.current[index] = el; }}
                type="button"
                role="tab"
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveId(entry.id)}
                onKeyDown={event => onTabKeyDown(event, index)}
                className="glovebox-tab"
                data-active={selected ? "" : undefined}
              >
                {entry.tab}
              </button>
            );
          })}
        </div>
      </div>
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
