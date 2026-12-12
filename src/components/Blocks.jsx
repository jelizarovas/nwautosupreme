import * as React from "react";
import { Button } from "@jel/ui";
import { SMS } from "../lib/contact.js";
import { useQuote } from "../lib/quote.jsx";
import { faqFor } from "../data/faq.js";
import { SectionHead } from "./ui.jsx";
import { ChevronRightIcon, MessageIcon, PauseIcon, PlayIcon } from "../icons/automotive-icons.jsx";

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
              <p className="m-0 max-w-[42rem] pb-5 pe-6 text-base leading-relaxed text-ink-soft">{entry.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CallBand() {
  const { openQuote } = useQuote();
  return (
    <section aria-labelledby="call-band-title" className="studio-dark">
      <div className="wrap flex flex-wrap items-center justify-between gap-6 py-12 lg:py-16">
        <SectionHead id="call-band-title" title="What do you drive?" lede="Send the year, make and model. A photo helps us see the details." />
        <div className="flex flex-wrap gap-2">
          <Button label="Get a quote" emphasis="solid" size="lg" className="rounded-full" onPress={() => openQuote()} />
          <Button as="a" href={SMS} icon={MessageIcon} label="Text a photo" emphasis="soft" showLabel size="lg" className="rounded-full text-white" />
        </div>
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
