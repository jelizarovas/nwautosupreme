import * as React from "react";
import { Button, ButtonGroup } from "@jel/ui";
import { Link } from "../lib/router.jsx";
import { useQuote } from "../lib/quote.jsx";
import { itemById } from "../lib/catalogue.js";
import { PAIRS } from "../lib/before-after-pairs.js";
import { BUSINESS, TEL } from "../lib/contact.js";
import { Price, SectionHead } from "../components/ui.jsx";
import { TintSimulator } from "../components/TintSimulator.jsx";
import { LeatherBuilder } from "../components/LeatherBuilder.jsx";
import { BeforeAfterStudio } from "../components/BeforeAfter.jsx";
import { WindowSticker } from "../components/WindowSticker.jsx";
import { WorkBento } from "../components/Catalogue.jsx";
import { BrandStrip, CallBand, Faq, Promises } from "../components/Blocks.jsx";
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
        <img src={heroAfter} width={1200} height={1000} fetchPriority="high"
          alt="Studio comparison: gray cloth becomes diamond-stitched leather, clear windows get tinted and silver wheels turn gloss black." />
      </picture>
      <picture className="hero-before">
        <source media="(max-width: 600px)" srcSet={heroBeforeMobile} />
        <img src={heroBefore} width={1200} height={1000} fetchPriority="low" alt="" />
      </picture>
      <fieldset className="hero-switch">
        <legend className="sr-only">Preview seat, tint and wheel upgrades</legend>
        <input className="sr-only" type="radio" name="hero-view" id="hero-before" />
        <label htmlFor="hero-before">Before</label>
        <input className="sr-only" type="radio" name="hero-view" id="hero-after" defaultChecked />
        <label htmlFor="hero-after">After</label>
      </fieldset>
    </div>
  );
}

export function Home() {
  const { openQuote } = useQuote();
  const [stylingTab, setStylingTab] = React.useState("wheels");
  const wheelItem = itemById("item-18");
  const taillightItem = itemById("item-17");
  const activeStyling = stylingTab === "taillights"
    ? { item: taillightItem, unit: "Gloss smoke film" }
    : { item: wheelItem, unit: "All four wheels" };
  return (
    <>
      <section id="hero" aria-labelledby="hero-title" className="studio-dark relative -mt-[5.5rem] overflow-hidden sm:-mt-[6.5rem]">
        <div className="hero-layout wrap">
          <div className="hero-copy relative flex flex-col items-start">
            <p className="hero-location m-0">Auto customization in Renton, WA</p>
            <h1 id="hero-title" className="m-0 text-white">
              The options <br />you wish came <br /><span>standard.</span>
            </h1>
            <p className="hero-intro m-0">
              Swap cloth seats for heated leather, tint the windows or add remote start without trading in your car.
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

      {/* Services: Monroney window sticker optional-equipment builder */}
      <section aria-labelledby="services-title" className="monroney-section">
        <div className="wrap pb-20 pt-12 lg:pb-28 lg:pt-20">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <SectionHead id="services-title" title="What we install" />
            <PriceBookLink />
          </div>
          <WindowSticker />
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

      {/* 2. Wheels & styling: clearcoat bodywork with fuel-door cutout */}
      <section aria-labelledby="wheels-title" className="surface-bodywork">
        <div className="wrap py-14 lg:py-24">
          <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.25fr)] lg:gap-x-12">
            <div className="flex flex-col items-start gap-5 lg:self-end">
              <SectionHead id="wheels-title" title="Wheels & tail lights" />
              <ButtonGroup
                label="Styling preview"
                options={[
                  { value: "wheels", label: "Wheels" },
                  { value: "taillights", label: "Tail lights" },
                ]}
                value={stylingTab}
                onChange={setStylingTab}
                size="lg"
                collapse="segments"
                shape="round"
              />
              <p className="hidden text-ink-soft lg:block">Preview: {PAIRS.find(pair => pair.id === stylingTab).shortCaption}</p>
            </div>
            <BeforeAfterStudio
              value={stylingTab}
              onChange={setStylingTab}
              only={["wheels", "taillights"]}
              showPicker={false}
              compactCaption
              className="fuel-door-frame min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1"
            />
            <div className="flex flex-wrap items-center justify-between gap-4 lg:justify-start lg:gap-7 lg:self-start">
              <div className="flex flex-col gap-1">
                <Price amount={activeStyling.item.price.amount} from={activeStyling.item.price.kind === "starting"} className="text-3xl sm:text-4xl" live />
                <span className="text-sm text-muted-foreground">{activeStyling.unit}</span>
              </div>
              <Button label="Get a quote" emphasis="solid" size="lg" className="rounded-full" onPress={() => openQuote({ service: activeStyling.item.quoteLabel })} />
            </div>
          </div>
        </div>
      </section>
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
      <section aria-labelledby="leather-title" className="studio-dark surface-dash relative overflow-x-clip pb-24 pt-20 lg:pb-32 lg:pt-24">
        <DashboardTexture dark />
        <DashVents />
        <div className="wrap">
          <SectionHead id="leather-title" title="Leather & heated seats" className="mb-6" />
          <LeatherBuilder />
        </div>
      </section>
      <StitchSeam flip rows="bottom" overlap="top" />

      {/* Selected work: light dash pebble grain clipped directly to the wavy stitch seam */}
      <SeamSection flip aria-labelledby="featured-title" className="surface-dash-light pb-14 pt-24 lg:pb-24 lg:pt-32">
        <DashboardTexture />
        <div className="wrap">
          <WorkBento />
        </div>
      </SeamSection>

      <section aria-labelledby="promise-title" className="bg-surface-2 py-12 lg:py-16">
        <div className="wrap grid items-start gap-7 lg:grid-cols-[0.85fr_1.65fr] lg:gap-16">
          <SectionHead id="promise-title" title="Warranties" />
          <Promises />
        </div>
      </section>

      <Faq topic="home" />
      <CallBand />
    </>
  );
}
