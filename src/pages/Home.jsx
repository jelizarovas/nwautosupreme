import * as React from "react";
import { Button } from "@jel/ui";
import { Link } from "../lib/router.jsx";
import { useQuote, useServiceRequest } from "../lib/quote.jsx";
import { categoryById } from "../lib/catalogue.js";
import { serviceOptions } from "../lib/quote-details.js";
import { PAIRS } from "../lib/before-after-pairs.js";
import { Price, SectionHead } from "../components/ui.jsx";
import { TintSimulator } from "../components/TintSimulator.jsx";
import { LeatherBuilder } from "../components/LeatherBuilder.jsx";
import { BeforeAfterSlider } from "../components/BeforeAfter.jsx";
import { ServiceCards } from "../components/ServiceCards.jsx";
import { WorkBento } from "../components/Catalogue.jsx";
import { BrandStrip, CallBand, Faq, Promises } from "../components/Blocks.jsx";
import { BUSINESS } from "../lib/contact.js";
import { ChevronRightIcon, MapPinIcon, MessageIcon } from "../icons/automotive-icons.jsx";
import heroAfter from "../assets/studio/hero-after.webp";
import heroAfterMobile from "../assets/studio/hero-after-mobile.webp";
import heroBefore from "../assets/studio/hero-before.webp";
import heroBeforeMobile from "../assets/studio/hero-before-mobile.webp";
import { PpfEstimator } from "../components/PpfEstimator.jsx";
import seatDetail from "../assets/studio/work/thumbs/alea-leather-custom-diamond-stitch-seats.webp";
import tintedSUV from "../assets/studio/work/thumbs/window-tint-full-suv.webp";
import tailLight from "../assets/studio/work/thumbs/xpel-smoked-tail-lights.webp";

function PriceBookLink() {
  return (
    <Button as={Link} to="/price-book" label="Price book" emphasis="quiet" showLabel size="md" className="rounded-full">
      <ChevronRightIcon size={18} aria-hidden="true" />
    </Button>
  );
}

function HeroComparison() {
  return (
    <div className="hero-comparison">
      <picture>
        <source media="(max-width: 600px)" srcSet={heroAfterMobile} />
        <img src={heroAfter} width={1248} height={832} fetchPriority="high"
          alt="Two technicians detail a silver sedan in a simulated comparison of seat upholstery, window tint and wheel finishes." />
      </picture>
      <picture className="hero-before">
        <source media="(max-width: 600px)" srcSet={heroBeforeMobile} />
        <img src={heroBefore} width={1248} height={832} fetchPriority="low" decoding="async" alt="" />
      </picture>
      <span className="preview-note">Simulated preview</span>
      <fieldset className="hero-switch">
        <legend className="sr-only">Preview seat, tint and wheel upgrades</legend>
        <input className="sr-only" type="radio" name="hero-view" id="hero-before" />
        <label htmlFor="hero-before">Before<span className="sr-only">: cloth seats, clear glass and silver wheels</span></label>
        <input className="sr-only" type="radio" name="hero-view" id="hero-after" defaultChecked />
        <label htmlFor="hero-after">After<span className="sr-only">: leather seats, tinted glass and black wheels</span></label>
      </fieldset>
    </div>
  );
}

const stylingOptions = serviceOptions(categoryById("paint-protection-styling"));
const finishes = [
  { id: "wheels", item: "item-18", finish: "Gloss black", scope: "Paint for all four wheels" },
  { id: "taillights", item: "item-17", finish: "Smoked", scope: "XPEL gloss smoke film" },
].map(option => ({
  ...option,
  pair: PAIRS.find(pair => pair.id === option.id),
  line: stylingOptions.find(line => line.item === option.item),
}));

function StylingStudio() {
  const { openQuote, lines } = useQuote();
  const [active, setActive] = React.useState(finishes[0]);
  const { pair, line, scope } = active;
  return (
    <section aria-labelledby="wheels-title" className="surface-bodywork">
      <div className="wrap relative z-[1] grid items-center gap-5 py-8 lg:grid-cols-[minmax(0,0.84fr)_minmax(0,1.35fr)] lg:gap-x-14 lg:gap-y-7 lg:py-12">
        <div className="flex flex-col gap-5 lg:self-end lg:gap-7">
          <SectionHead id="wheels-title" title="Wheels & tail lights" />
          <fieldset className="finish-picker">
            <legend className="sr-only">Choose a finish to preview</legend>
            {finishes.map(option => (
              <label key={option.id}>
                <input type="radio" className="sr-only" name="styling" value={option.id} checked={active === option} onChange={() => setActive(option)} />
                <img src={option.pair.after.src} alt="" width="88" height="88" loading="lazy" decoding="async" />
                <span>{option.pair.label}<small>{option.finish}</small></span>
              </label>
            ))}
          </fieldset>
        </div>
        <BeforeAfterSlider key={pair.id} pair={pair} hideCaption chin={<span>Drag to compare</span>}
          className="fuel-door-frame lg:col-start-2 lg:row-span-2 lg:row-start-1" />
        <div className="flex flex-wrap items-center justify-between gap-3 lg:self-start">
          <div className="flex flex-col gap-1">
            <Price amount={line.price} from={line.from} className="text-3xl sm:text-4xl" live />
            <span className="text-sm text-ink-soft">{scope}</span>
          </div>
          <Button label={lines.some(entry => entry.id === line.id) ? "View estimate" : "Add to estimate"}
              emphasis="solid" size="lg" className="rounded-full" onPress={() => openQuote({ picks: [line] })} />
        </div>
      </div>
    </section>
  );
}

const previews = [
  ["window-tint", "Window tint"],
  ["seats-upholstery", "Leather & heat"],
  ["paint-protection-styling", "Paint protection"],
  ["styling", "Wheels & lights"],
];

function UpgradePreviews({ current, onChange }) {
  return (
    <section className="preview-shop" aria-labelledby="preview-title">
      <div className="wrap preview-nav">
        <SectionHead id="preview-title" title="Preview an upgrade" />
        <fieldset>
          <legend className="sr-only">Choose an upgrade to preview</legend>
          {previews.map(([id, name]) => (
            <label key={id}>
              <input type="radio" className="sr-only" name="studio" checked={current === id} onChange={() => onChange(id)} />
              {name}
            </label>
          ))}
        </fieldset>
      </div>
      <div hidden={current !== "window-tint"}>
        <section aria-labelledby="tint-sim-title" className="studio-dark surface-glass">
          <div className="wrap relative z-[1] pb-9 pt-7 md:pt-32">
            <TintSimulator headingId="tint-sim-title" heading="Window tint" />
          </div>
        </section>
      </div>
      <div hidden={current !== "seats-upholstery"}>
        <section aria-labelledby="leather-title" className="studio-dark surface-dash relative overflow-x-clip py-10">
          <div className="wrap">
            <SectionHead id="leather-title" title="Leather & heated seats" className="mb-6" />
            <LeatherBuilder />
          </div>
        </section>
      </div>
      <div hidden={current !== "paint-protection-styling"}>
        <section aria-labelledby="ppf-title" className="wrap py-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <SectionHead id="ppf-title" title="XPEL paint protection" />
            <Link to="/services/paint-protection" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent-ink hover:underline">
              Service details <ChevronRightIcon size={16} aria-hidden="true" />
            </Link>
          </div>
          <PpfEstimator home />
        </section>
      </div>
      <div hidden={current !== "styling"}><StylingStudio /></div>
    </section>
  );
}

export function Home() {
  const [preview, setPreview] = React.useState("window-tint");
  const { lines } = useQuote();
  const { photoLink, startRequest } = useServiceRequest();
  return (
    <>
      <section id="hero" aria-labelledby="hero-title" className="studio-dark relative overflow-hidden">
        <div className="hero-layout wrap">
          <div className="hero-copy relative flex flex-col items-start">
            <Link to="/contact" className="hero-location"><MapPinIcon size={17} aria-hidden="true" /> {BUSINESS.city}, {BUSINESS.region}</Link>
            <h1 id="hero-title" className="m-0 text-white">
              The options <br />you wish came <br /><span>standard.</span>
            </h1>
            <p className="hero-intro m-0">
              Keep your car. Trade the cloth for heated leather, tint the glass or add remote start.
            </p>
            <div className="hero-actions mt-1 flex flex-wrap items-center gap-x-6 gap-y-2 sm:gap-x-7">
              {lines.length ? (
                <Button label="Get a quote" onPress={startRequest} emphasis="solid" size="lg" className="rounded-full" />
              ) : (
                <Button as={Link} to="/#services-title" label="See prices" emphasis="solid" size="lg" className="rounded-full" />
              )}
              <a href={photoLink} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-white hover:underline sm:text-base">
                <MessageIcon size={18} aria-hidden="true" /> Text Carlos
              </a>
            </div>
          </div>
          <HeroComparison />
        </div>
      </section>

      <div className="shop-intro">
        <div className="wrap">
          <p><strong>Installed in {BUSINESS.city}</strong>Talk with {BUSINESS.owner} about fit, pricing and scheduling.</p>
          <Link to="/#featured-title">
            <span className="work-samples" aria-hidden="true">
              {[seatDetail, tailLight, tintedSUV].map(src => <img key={src} alt="" src={src} width="58" height="48" />)}
            </span>
            See our work <ChevronRightIcon size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
      <section aria-labelledby="services-title">
        <div className="wrap py-10 lg:py-14">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <SectionHead id="services-title" title="What we install" />
            <PriceBookLink />
          </div>
          <p className="mb-6 text-ink-soft">Choose services to build one itemized estimate.</p>
          <ServiceCards onPreview={setPreview} />
        </div>
      </section>
      <UpgradePreviews current={preview} onChange={setPreview} />
      <section aria-labelledby="featured-title" className="wrap py-12 lg:py-16">
        <WorkBento />
      </section>
      <BrandStrip />
      <section aria-label="Warranties" className="wrap pt-10"><Promises /></section>
      <Faq topic="home" />
      <CallBand />
    </>
  );
}
