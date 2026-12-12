import * as React from "react";
import { Button } from "@jel/ui";
import { Link } from "../lib/router.jsx";
import { useQuote } from "../lib/quote.jsx";
import { categoryById } from "../lib/catalogue.js";
import { serviceOptions } from "../lib/quote-details.js";
import { PAIRS } from "../lib/before-after-pairs.js";
import { BUSINESS, TEL } from "../lib/contact.js";
import { Price, SectionHead } from "../components/ui.jsx";
import { TintSimulator } from "../components/TintSimulator.jsx";
import { LeatherBuilder } from "../components/LeatherBuilder.jsx";
import { BeforeAfterSlider } from "../components/BeforeAfter.jsx";
import { ServiceCards } from "../components/ServiceCards.jsx";
import { WorkBento } from "../components/Catalogue.jsx";
import { BrandStrip, CallBand, Faq } from "../components/Blocks.jsx";
import { DashVents, FenderFlare, FritDivider, SeamSection, StitchSeam, WeatherStrip } from "../components/Dividers.jsx";
import {
  ChevronRightIcon, PhoneIcon,
} from "../icons/automotive-icons.jsx";
import heroAfter from "../assets/studio/hero-after.webp";
import heroAfterMobile from "../assets/studio/hero-after-mobile.webp";
import heroBefore from "../assets/studio/hero-before.webp";
import heroBeforeMobile from "../assets/studio/hero-before-mobile.webp";
import dashboardDark from "../assets/textures/dashboard-dark.webp";
import dashboardLight from "../assets/textures/dashboard-light.webp";
import { useTheme } from "../lib/theme.jsx";
import { PpfEstimator } from "../components/PpfEstimator.jsx";

function DashboardTexture({ dark = false }) {
  const { mode } = useTheme();
  return (
    <img className="dashboard-texture" src={dark || mode === "dark" ? dashboardDark : dashboardLight}
      width={896} height={504} alt="" loading="lazy" decoding="async" />
  );
}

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
          alt="Studio comparison of a silver sedan before and after upholstery, tint and wheel upgrades." />
      </picture>
      <picture className="hero-before">
        <source media="(max-width: 600px)" srcSet={heroBeforeMobile} />
        <img src={heroBefore} width={1248} height={832} fetchPriority="low" decoding="async" alt="" />
      </picture>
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
  const { openQuote } = useQuote();
  const [active, setActive] = React.useState(finishes[0]);
  const { pair, line, scope } = active;
  return (
    <section aria-labelledby="wheels-title" className="surface-bodywork">
      <div className="wrap relative z-[1] grid items-center gap-5 pb-12 pt-16 lg:grid-cols-[minmax(0,0.84fr)_minmax(0,1.35fr)] lg:gap-x-14 lg:gap-y-7 lg:py-20">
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
          <Button label="Get a quote" emphasis="solid" size="lg" className="rounded-full" onPress={() => openQuote({
            service: line.label, lines: [{ ...line, label: `${active.finish} ${pair.label.toLowerCase()}: ${scope}` }],
          })} />
        </div>
      </div>
    </section>
  );
}

export function Home() {
  const { openQuote } = useQuote();
  return (
    <>
      <section id="hero" aria-labelledby="hero-title" className="studio-dark relative overflow-hidden">
        <div className="hero-layout wrap">
          <div className="hero-copy relative flex flex-col items-start">
            <p className="hero-location m-0">Auto customization in Renton, WA</p>
            <h1 id="hero-title" className="m-0 text-white">
              The options <br />you wish came <br /><span>standard.</span>
            </h1>
            <p className="hero-intro m-0">
              Keep your car. Trade the cloth for heated leather, tint the glass or add remote start.
            </p>
            <div className="hero-actions mt-1 flex flex-wrap items-center gap-x-4 gap-y-2 sm:gap-x-7">
              <Button label="Get a quote" emphasis="solid" size="lg" className="rounded-full" onPress={() => openQuote()} />
              <Link to="/#services-title" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-white no-underline hover:underline sm:text-base">
                See prices <ChevronRightIcon size={16} aria-hidden="true" />
              </Link>
              <a href={TEL} className="inline-grid size-12 place-items-center rounded-full border border-white/40 text-white hover:bg-white/10 md:hidden">
                <PhoneIcon size={19} aria-hidden="true" /><span className="sr-only">Call {BUSINESS.phone}</span>
              </a>
            </div>
          </div>
          <HeroComparison />
        </div>
      </section>

      <BrandStrip />

      <section aria-labelledby="services-title">
        <div className="wrap pb-20 pt-12 lg:pb-28 lg:pt-20">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <SectionHead id="services-title" title="What we install" />
            <PriceBookLink />
          </div>
          <ServiceCards />
        </div>
      </section>
      {/* 1. Window tint: smoked-glass studio, rearview mirror mounted in front of the ceramic frit dots */}
      <section aria-labelledby="tint-sim-title" className="studio-dark surface-glass">
        <FritDivider flip className="divider-frit-inset" />
        <div className="wrap relative z-[1] pb-16 pt-24 md:pb-24 md:pt-36 lg:pt-44">
          <TintSimulator headingId="tint-sim-title" heading="Window tint" />
        </div>
      </section>
      <WeatherStrip from={null} to="base" />

      <StylingStudio />
      <section aria-labelledby="ppf-title" className="wrap pb-20 lg:pb-28">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-12 lg:pt-16">
          <SectionHead id="ppf-title" title="XPEL paint protection" />
          <Link to="/services/paint-protection" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent-ink no-underline hover:underline">
            Service details <ChevronRightIcon size={16} aria-hidden="true" />
          </Link>
        </div>
        <PpfEstimator home />
      </section>
      <FenderFlare from="base" to="dash" />
      <StitchSeam straight rows="bottom" overlap="bottom" />

      {/* 3. Interior: dark soft-touch dashboard section after the light wheels section */}
      <section aria-labelledby="leather-title" className="studio-dark surface-dash relative overflow-x-clip pb-24 pt-14 lg:pb-28 lg:pt-20">
        <DashboardTexture dark />
        <DashVents />
        <div className="wrap">
          <SectionHead id="leather-title" title="Leather & heated seats" className="mb-6" />
          <LeatherBuilder />
        </div>
      </section>
      <StitchSeam flip rows="bottom" overlap="top" />

      {/* Selected work: light dash pebble grain clipped directly to the wavy stitch seam */}
      <SeamSection flip aria-labelledby="featured-title" className="surface-dash-light pb-12 pt-28 lg:pb-20 lg:pt-32">
        <DashboardTexture />
        <div className="wrap">
          <WorkBento />
        </div>
      </SeamSection>

      <Faq topic="home" />
      <CallBand />
    </>
  );
}
