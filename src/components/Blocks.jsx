import * as React from "react";
import { Button } from "@jel/ui";
import { useQuote, useServiceRequest } from "../lib/quote.jsx";
import { faqFor } from "../data/faq.js";
import { SectionHead } from "./ui.jsx";
import { ChevronRightIcon, MessageIcon, WarrantyRibbonIcon } from "../icons/automotive-icons.jsx";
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

const PHOTO_TIPS = {
  "convertible-tops": "Show the whole top with the roof up, then add a close-up of the area you want replaced.",
  electronics: "For a radio upgrade, include a photo of your dashboard. For remote start, tell Carlos your trim level.",
  "seats-upholstery": "Include a photo of your seats and a close-up of any worn stitching or torn upholstery.",
  "window-tint": "Tell Carlos which windows you want tinted and whether the glass already has film.",
  "paint-protection-styling": "Show the panels, wheels or lights you want to change.",
};

export function CallBand({ category }) {
  const { draft, setDraft } = useQuote();
  const { offerRequest, photoLink, building } = useServiceRequest(category);
  const { vehicle } = draft;
  const vehicleId = React.useId();
  const startQuote = event => {
    event.preventDefault();
    // An estimate that is under way stays as it is. The form offers this page's service instead.
    offerRequest();
  };

  return (
    <section aria-labelledby="call-band-title" className="studio-dark">
      <div className="wrap call-band py-10 lg:py-16">
        <SectionHead id="call-band-title" title={building ? "Which windows need film?" : "What do you drive?"}
          lede={building ? "Send a photo and rough window sizes for your home or business." : PHOTO_TIPS[category?.id] ?? "A photo of your seats, glass or paint helps us see the details."} />
        <form aria-labelledby="call-band-title" onSubmit={startQuote}>
          {!building && <label htmlFor={vehicleId} className="flex flex-wrap items-baseline gap-x-2 text-sm font-semibold">
            Year, make and model <span className="font-normal text-muted-foreground">Optional for now</span>
          </label>}
          <div className="call-band-controls">
            {!building && <div className="call-band-vehicle">
              <svg aria-hidden="true" width="26" height="26" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="m5 12 2.4-5A2 2 0 0 1 9.2 6h9.6a2 2 0 0 1 1.8 1L23 12m-18 0h18l2 3v5H3v-5l2-3Zm0 0-2-1m20 1 2-1M6 16l3 .5m13-.5-3 .5M5 20v2h3v-2m12 0v2h3v-2" />
              </svg>
              <input id={vehicleId} name="vehicle" type="text" autoComplete="off" enterKeyHint="next" placeholder="2021 Toyota Tacoma"
                value={vehicle} onChange={event => setDraft({ ...draft, vehicle: event.target.value })} />
            </div>}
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

export function Warranties() {
  return (
    <section className="warranty-terms" aria-labelledby="warranty-title">
      <h2 id="warranty-title"><WarrantyRibbonIcon size={22} />Warranties</h2>
      <dl>
        <div>
          <dt>Global Express window tint</dt>
          <dd>Lifetime</dd>
        </div>
        <div>
          <dt>Alea front heated seats</dt>
          <dd>3 years <span>or</span> <span className="whitespace-nowrap">36,000 miles</span></dd>
        </div>
      </dl>
    </section>
  );
}

const BRANDS = ["Alea Leather", "Global Window Films", "XPEL", "Kenwood", "JVC", "Boss", "AudioControl", "Soundstream"];

export function BrandStrip() {
  return (
    <section className="wrap brand-list" aria-label="Brands we install">
      <span>Brands we install</span>
      <ul>{BRANDS.map(brand => <li key={brand}>{brand}</li>)}</ul>
    </section>
  );
}
