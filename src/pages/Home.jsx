import * as React from "react";
import { Button, ButtonGroup } from "@jel/ui";
import { Link } from "../lib/router.jsx";
import { useQuote } from "../lib/quote.jsx";
import { itemById } from "../lib/catalogue.js";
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
  ChevronRightIcon, PhoneIcon, ShieldPpfIcon,
} from "../icons/automotive-icons.jsx";
import heroStudio from "../assets/studio/hero-studio.jpg";

const FEATURED = [
  { id: "item-01" },
  { id: "item-10" },
  { id: "item-16" },
  { id: "item-17" },
  { id: "item-18" },
];

function PriceBookLink() {
  return (
    <Button as={Link} to="/price-book" label="Price book" emphasis="quiet" showLabel size="md" className="rounded-full">
      <ChevronRightIcon size={18} aria-hidden="true" />
    </Button>
  );
}

export function Home() {
  const { openQuote } = useQuote();
  const [stylingTab, setStylingTab] = React.useState("wheels");
  const wheelItem = itemById("item-18");
  const taillightItem = itemById("item-17");
  const ppfItem = itemById("item-16");
  const activeStyling = stylingTab === "taillights"
    ? { item: taillightItem, unit: "Pair of tail lights" }
    : { item: wheelItem, unit: "Full set of four" };
  return (
    <>
      {/* Full-bleed studio hero. Uses svh (not dvh) so mobile browser address-bar collapse never jerks the layout. */}
      <section id="hero" aria-labelledby="hero-title" className="studio-dark relative -mt-[5.5rem] flex min-h-[min(100svh,60rem)] items-end overflow-hidden pt-28 sm:-mt-[6.5rem] sm:pt-36">
        <div className="hero-media" aria-hidden="true">
          <img src={heroStudio} alt="" width={1344} height={756} fetchPriority="high" decoding="async" />
        </div>
        <div className="wrap relative z-10 pb-16 lg:pb-24">
          <div className="flex max-w-[58rem] flex-col gap-6">
            <h1 id="hero-title" className="rise m-0 text-[clamp(2.75rem,6.4vw,5.75rem)] font-extrabold leading-[0.98] text-white" style={{ "--i": 0 }}>
              Leather, tint, and paint protection done right.
            </h1>
            <p className="rise m-0 max-w-[38rem] text-[clamp(1.05rem,1.5vw,1.3rem)] text-white/80" style={{ "--i": 1 }}>
              Alea leather, Global Express window tint, and XPEL protection. Installed in Renton.
            </p>
            <div className="rise flex flex-wrap gap-3" style={{ "--i": 2 }}>
              <Button label="Get a quote" emphasis="solid" size="lg" className="rounded-full" onPress={() => openQuote()} />
              <Button as="a" href={TEL} label={`Call ${BUSINESS.phone}`} emphasis="soft" tone="neutral" size="lg" icon={PhoneIcon} className="rounded-full" />
            </div>
          </div>
        </div>
      </section>

      <BrandStrip />

      {/* Services: Monroney window sticker optional-equipment builder */}
      <section aria-labelledby="services-title" className="monroney-section">
        <div className="wrap pb-32 pt-16 lg:pb-40 lg:pt-20">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <SectionHead id="services-title" title="Services" />
            <PriceBookLink />
          </div>
          <WindowSticker />
        </div>
      </section>
      {/* 1. Window tint: smoked-glass studio, rearview mirror mounted in front of the ceramic frit dots */}
      <section aria-labelledby="tint-sim-title" className="studio-dark surface-glass">
        <FritDivider flip className="divider-frit-inset" />
        <div className="wrap relative z-[1] pb-20 pt-28 md:pb-28 md:pt-48 lg:pb-36 lg:pt-56">
          <TintSimulator headingId="tint-sim-title" heading="Window tint" />
        </div>
      </section>
      <WeatherStrip from={null} to="base" />

      {/* 2. Wheels & styling: clearcoat bodywork with fuel-door cutout */}
      <section aria-labelledby="wheels-title" className="surface-bodywork">
        <div className="wrap pb-28 pt-28 lg:pb-36 lg:pt-36">
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-12">
            <div className="flex flex-col items-start gap-6">
              <SectionHead id="wheels-title" title="Wheels and styling" />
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
              <div className="flex flex-wrap items-center gap-5">
                <div className="flex flex-col gap-0.5">
                  <Price amount={activeStyling.item?.price.amount} className="text-4xl sm:text-5xl" live />
                  <span className="text-sm text-muted-foreground">{activeStyling.unit}</span>
                </div>
                <Button
                  label="Quote"
                  emphasis="solid"
                  size="lg"
                  className="rounded-full"
                  onPress={() => openQuote({ service: activeStyling.item?.quoteLabel || "Wheel paint" })}
                />
              </div>
              <Link
                to="/services/paint-protection"
                className="group inline-flex items-center gap-2.5 border-t border-border/70 pt-4 text-sm font-medium text-ink-soft no-underline transition-colors hover:text-foreground"
              >
                <ShieldPpfIcon size={17} aria-hidden="true" className="text-muted-foreground" />
                <span>XPEL paint protection</span>
                <span className="text-muted-foreground">· {ppfItem?.price.label || "From $799"}</span>
                <ChevronRightIcon size={16} aria-hidden="true" className="text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
            <BeforeAfterStudio
              value={stylingTab}
              onChange={setStylingTab}
              only={["wheels", "taillights"]}
              showPicker={false}
              compactCaption
              className="fuel-door-frame"
            />
          </div>
        </div>
      </section>
      <FenderFlare from="base" to="dash" />
      <StitchSeam straight rows="bottom" overlap="bottom" />

      {/* 3. Interior: dark soft-touch dashboard section after the light wheels section */}
      <section aria-labelledby="leather-title" className="studio-dark surface-dash relative overflow-x-clip pb-36 pt-24 lg:pb-44 lg:pt-32">
        <DashVents />
        <div className="wrap">
          <SectionHead id="leather-title" title="Interior" className="mb-8" />
          <LeatherBuilder />
        </div>
      </section>
      <StitchSeam flip overlap="top" />

      {/* Selected work: light dash pebble grain clipped directly to the wavy stitch seam */}
      <SeamSection flip aria-labelledby="featured-title" className="surface-dash-light pb-20 pt-36 lg:pb-28 lg:pt-44">
        <div className="wrap">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <SectionHead id="featured-title" title="Selected work" />
            <PriceBookLink />
          </div>
          <WorkBento tiles={FEATURED.map(entry => ({ ...entry, item: itemById(entry.id) })).filter(entry => entry.item?.image)} />
        </div>
      </SeamSection>

      <section aria-labelledby="promise-title" className="bg-surface-2 py-16 lg:py-24">
        <div className="wrap">
          <SectionHead id="promise-title" title="Built to last" className="mb-10" />
          <Promises />
        </div>
      </section>

      <Faq topic="home" />
      <CallBand />
    </>
  );
}
