import * as React from "react";
import { Button } from "@jel/ui";
import { SMS, smsWith } from "../lib/contact.js";
import { useQuote } from "../lib/quote.jsx";
import { faqFor } from "../data/faq.js";
import { SectionHead } from "./ui.jsx";
import { ChevronRightIcon, MessageIcon, PauseIcon, PlayIcon } from "../icons/automotive-icons.jsx";
import "./CallBand.css";

export function Faq({ topic, title = "Common questions", className }) {
  const entries = faqFor(topic);
  if (!entries.length) return null;
  return (
    <section aria-labelledby={`faq-${topic}`} className={className}>
      <div className="wrap grid gap-7 py-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.65fr)] lg:gap-16 lg:py-20">
        <SectionHead id={`faq-${topic}`} title={title} className="lg:sticky lg:top-28 lg:self-start" />
        <div className="faq divide-y divide-border/70 border-y border-border/70">
          {entries.map(entry => (
            <details key={entry.q}>
              <summary className="flex items-center justify-between gap-5 py-5 text-base font-semibold text-foreground transition-colors hover:text-accent-ink sm:text-lg">
                {entry.q}
                <ChevronRightIcon size={20} className="faq-chevron shrink-0 text-muted-foreground" aria-hidden="true" />
              </summary>
              <div className="faq-answer">
                <p className="m-0 max-w-[42rem] pb-5 pe-6 text-base leading-relaxed text-ink-soft">{entry.a}</p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CallBand() {
  const { openQuote } = useQuote();
  const vehicleId = React.useId();
  const [vehicle, setVehicle] = React.useState("");
  const photoLink = vehicle.trim() ? smsWith(`Hi Carlos, I'd like a quote for my ${vehicle.trim()}.`) : SMS;
  const startQuote = event => {
    event.preventDefault();
    openQuote({ vehicle: vehicle.trim() });
    setVehicle("");
  };

  return (
    <section aria-labelledby="call-band-title" className="studio-dark">
      <div className="wrap call-band py-10 lg:py-16">
        <SectionHead id="call-band-title" title="What do you drive?" lede="A photo of your seats, glass or paint helps us see the details." />
        <form aria-labelledby="call-band-title" onSubmit={startQuote}>
          <label htmlFor={vehicleId} className="flex flex-wrap items-baseline gap-x-2 text-sm font-semibold">
            Year, make and model <span className="font-normal text-muted-foreground">Optional for now</span>
          </label>
          <div className="call-band-controls">
            <div className="call-band-vehicle">
              <svg aria-hidden="true" width="26" height="26" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="m5 12 2.4-5A2 2 0 0 1 9.2 6h9.6a2 2 0 0 1 1.8 1L23 12m-18 0h18l2 3v5H3v-5l2-3Zm0 0-2-1m20 1 2-1M6 16l3 .5m13-.5-3 .5M5 20v2h3v-2m12 0v2h3v-2" />
              </svg>
              <input id={vehicleId} name="vehicle" type="text" autoComplete="off" enterKeyHint="next" placeholder="2021 Toyota Tacoma"
                value={vehicle} onChange={event => setVehicle(event.target.value)} />
            </div>
            <div className="call-band-actions">
              <Button type="submit" label="Get a quote" emphasis="solid" size="lg" className="rounded-full" />
              <Button as="a" href={photoLink} icon={MessageIcon} label="Text a photo" emphasis="soft" showLabel size="lg" className="rounded-full text-white" />
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}

export function Promises() {
  return (
    <dl className="warranty-terms m-0 grid gap-x-8 gap-y-6 sm:grid-cols-[0.8fr_1.2fr]">
      <div className="border-t border-border pt-4">
        <dt className="text-sm font-medium text-ink-soft">Global Express window tint</dt>
        <dd className="m-0 mt-2 text-2xl font-bold tracking-tight xl:text-3xl">Lifetime</dd>
      </div>
      <div className="border-t border-border pt-4">
        <dt className="text-sm font-medium text-ink-soft">Alea front heated seats</dt>
        <dd className="m-0 mt-2 text-2xl font-bold tracking-tight xl:text-3xl">3 years <span className="text-base font-normal text-muted-foreground">or</span> 36,000 miles</dd>
      </div>
    </dl>
  );
}

const BRANDS = ["Alea Leather", "Global Window Films", "XPEL", "Kenwood", "JVC", "Boss", "AudioControl", "Soundstream"];

// Full-bleed dark brand ticker with thick bold scrolling letters. Pauses on hover and offscreen; static under reduced motion.
export function BrandStrip() {
  const ref = React.useRef(null);
  const [offscreen, setOffscreen] = React.useState(false);
  const [paused, setPaused] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined" || !("IntersectionObserver" in window)) return undefined;
    const io = new IntersectionObserver(
      entries => setOffscreen(!entries[0]?.isIntersecting),
      { rootMargin: "100px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={ref} aria-label="Brands we install" className="brand-ribbon" data-paused={paused || offscreen ? "" : undefined}>
      <div className="brand-control">
        <Button label={paused ? "Resume scrolling brands" : "Pause scrolling brands"} icon={paused ? PlayIcon : PauseIcon} hitArea="touch" onPress={() => setPaused(value => !value)} />
      </div>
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
