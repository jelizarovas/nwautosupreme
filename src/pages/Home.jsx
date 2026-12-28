import * as React from "react";
import { Button } from "@jel/ui";
import "../components/ShopProof.css";
import { Link } from "../lib/router.jsx";
import { useTheme } from "../lib/theme.jsx";
import { useQuote, useServiceRequest } from "../lib/quote.jsx";
import { catalogue, categoryById } from "../lib/catalogue.js";
import { HERO } from "../lib/page-copy.js";
import { useNearViewport } from "../lib/use-near-viewport.js";
import { serviceOptions } from "../lib/quote-details.js";
import { PAIRS } from "../lib/before-after-pairs.js";
import { Price, SectionHead } from "../components/ui.jsx";
import { TintSimulator } from "../components/TintSimulator.jsx";
import { LeatherBuilder } from "../components/LeatherBuilder.jsx";
import { BeforeAfterSlider } from "../components/BeforeAfter.jsx";
import { ServiceCards } from "../components/ServiceCards.jsx";
import { WorkBento, WorkImage, workPhotos } from "../components/Catalogue.jsx";
import { BrandStrip, CallBand, Faq, Warranties } from "../components/Blocks.jsx";
import { DashVents, FenderFlare, FritDivider, SeamSection, StitchSeam, WeatherStrip } from "../components/Dividers.jsx";
import { BUSINESS } from "../lib/contact.js";
import { ChevronRightIcon, ExpandIcon, MapPinIcon, MessageIcon } from "../icons/automotive-icons.jsx";
import heroAfter from "../assets/studio/hero-after.webp";
import heroAfterMobile from "../assets/studio/hero-after-mobile.webp";
import heroBefore from "../assets/studio/hero-before.webp";
import heroBeforeMobile from "../assets/studio/hero-before-mobile.webp";
import dashboardDark from "../assets/textures/dashboard-dark.webp";
import dashboardLight from "../assets/textures/dashboard-light.webp";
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
    <Button as={Link} to="/price-book" label={`All ${catalogue.items.length} services`} emphasis="quiet" showLabel size="md" className="rounded-full text-accent-ink">
      <ChevronRightIcon size={18} aria-hidden="true" />
    </Button>
  );
}

function HeroComparison() {
  return (
    <div className="hero-comparison">
      <picture>
        <source media="(max-width: 600px)" srcSet={heroAfterMobile} />
        <img src={heroAfter} width={1440} height={870} fetchPriority="high"
          alt={HERO.alt} />
      </picture>
      <picture className="hero-before">
        <source media="(max-width: 600px)" srcSet={heroBeforeMobile} />
        <img src={heroBefore} width={1440} height={870} fetchPriority="low" decoding="async" alt="" />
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

const finishes = [
  { id: "wheels", item: "item-18", finish: "Gloss black", scope: "Paint for all four wheels" },
  { id: "taillights", item: "item-17", finish: "Smoked", scope: "XPEL gloss smoke film" },
].map(option => ({
  ...option,
  pair: PAIRS.find(pair => pair.id === option.id),
}));

function showPhoto(event, gallery, index) {
  // Safari doesn't focus a tapped button before the native dialog opens.
  event.currentTarget.focus({ preventScroll: true });
  gallery.current.openPhoto(index, event.currentTarget);
}

function InstallLink({ gallery, item }) {
  const index = workPhotos.findIndex(photo => photo.id === item);
  if (index < 0) return null;
  const photo = workPhotos[index];
  return (
    <button type="button" className="install-link" aria-haspopup="dialog" onClick={event => showPhoto(event, gallery, index)}>
      <WorkImage photo={photo} thumbnail />
      <span>Shop photo · {photo.title}</span>
      <ExpandIcon size={15} aria-hidden="true" />
    </button>
  );
}

function StylingStudio({ gallery }) {
  const section = React.useRef(null);
  const loadPhotos = useNearViewport(section);
  const { openQuote, lines } = useQuote();
  const picked = lines.findLast(line => finishes.some(finish => finish.item === line.item));
  const saved = finishes.find(finish => finish.item === picked?.item);
  const [active, setActive] = React.useState(saved ?? finishes[0]);
  React.useEffect(() => {
    if (saved) setActive(saved);
  }, [saved]);
  const { pair, scope } = active;
  const line = serviceOptions(categoryById("paint-protection-styling")).find(option => option.item === active.item);
  return (
    <section ref={section} id="wheels-preview" tabIndex={-1} aria-labelledby="wheels-title" className={loadPhotos ? "surface-bodywork" : undefined}>
      <div className="wrap relative z-[1] grid items-center gap-5 pb-12 pt-16 lg:grid-cols-[minmax(0,0.84fr)_minmax(0,1.35fr)] lg:gap-x-14 lg:gap-y-7 lg:py-20">
        <div className="flex flex-col gap-5 lg:self-end lg:gap-7">
          <SectionHead id="wheels-title" title="Wheels & tail lights" />
          <fieldset className="finish-picker">
            <legend className="sr-only">Choose a finish to preview</legend>
            {finishes.map(option => (
              <label key={option.id}>
                <input type="radio" className="sr-only" name="styling" value={option.id} checked={active === option} onChange={() => setActive(option)} />
                <img src={loadPhotos ? option.pair.after.src : undefined} alt="" width="88" height="88" loading="lazy" decoding="async" />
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
          <div className="w-full"><InstallLink gallery={gallery} item={active.item} /></div>
        </div>
      </div>
    </section>
  );
}

function UpgradePreviews({ gallery }) {
  return (
    <div id="preview-title">
      <section id="tint-preview" tabIndex={-1} aria-labelledby="tint-sim-title" className="studio-dark surface-glass">
        <FritDivider flip className="divider-frit-inset" />
        <div className="wrap relative z-[1] pb-16 pt-24 md:pb-24 md:pt-36 lg:pt-44">
          <TintSimulator headingId="tint-sim-title" heading="Window tint"
            renderInstall={item => <InstallLink gallery={gallery} item={item} />} />
        </div>
      </section>
      <WeatherStrip from={null} to="base" />

      <StylingStudio gallery={gallery} />

      <section id="ppf-preview" tabIndex={-1} aria-labelledby="ppf-title" className="wrap pb-20 lg:pb-28">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-12 lg:pt-16">
          <SectionHead id="ppf-title" title="XPEL paint protection" />
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
            <InstallLink gallery={gallery} item="item-16" />
            <Link to="/services/paint-protection" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent-ink hover:underline">
              Service details <ChevronRightIcon size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
        <PpfEstimator home />
      </section>

      <FenderFlare from="base" to="dash" />
      <StitchSeam straight rows="bottom" overlap="bottom" />
      <section id="leather-preview" tabIndex={-1} aria-labelledby="leather-title" className="studio-dark surface-dash relative overflow-x-clip pb-24 pt-14 lg:pb-28 lg:pt-20">
        <DashboardTexture dark />
        <DashVents />
        <div className="wrap">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <SectionHead id="leather-title" title="Leather & heated seats" />
            <InstallLink gallery={gallery} item="item-01" />
          </div>
          <LeatherBuilder />
        </div>
      </section>
      <StitchSeam flip rows="bottom" overlap="top" />
    </div>
  );
}

function ShopProof({ gallery }) {
  return (
    <section className="shop-proof" aria-labelledby="shop-proof-title">
      <div className="wrap">
        <div className="shop-proof-head">
          <h2 id="shop-proof-title">Installed in {BUSINESS.city}</h2>
          <p>Talk with {BUSINESS.owner} about fit, pricing and scheduling.</p>
          <a href="#featured-title" className="shop-proof-link">
            See all {workPhotos.length} shop photos <ChevronRightIcon size={16} aria-hidden="true" />
          </a>
        </div>
        <ul className="shop-proof-grid">
          {workPhotos.slice(0, 4).map((photo, index) => (
            <li key={photo.id}>
              <button type="button" className="shop-proof-card" aria-haspopup="dialog"
                aria-label={`View shop photo: ${photo.title}`} onClick={event => showPhoto(event, gallery, index)}>
                <WorkImage photo={photo} card />
                <span className="shop-proof-caption">{photo.title}</span>
                <span className="shop-proof-expand"><ExpandIcon size={15} aria-hidden="true" /></span>
              </button>
            </li>
          ))}
        </ul>
        <Warranties />
      </div>
    </section>
  );
}

export function Home() {
  const gallery = React.useRef(null);
  const { lines, inquiryLines } = useQuote();
  const { photoLink, startRequest } = useServiceRequest();
  return (
    <>
      <section id="hero" aria-labelledby="hero-title" className="studio-dark relative overflow-hidden">
        <div className="hero-layout wrap">
          <div className="hero-copy relative flex flex-col items-start">
            <Link to="/contact" className="hero-location"><MapPinIcon size={17} /> {BUSINESS.city}, {BUSINESS.region} · {BUSINESS.visitPolicy}</Link>
            <h1 id="hero-title" className="m-0 text-white">
              {HERO.lines[0]} <br />{HERO.lines[1]} <br /><span>{HERO.lines[2]}</span>
            </h1>
            <p className="hero-intro m-0">
              {HERO.intro}
            </p>
            <div className="hero-actions mt-1 flex flex-wrap items-center gap-x-6 gap-y-2 sm:gap-x-7">
              {lines.length || inquiryLines.length ? (
                <Button label="Get a quote" onPress={startRequest} emphasis="solid" size="lg" className="rounded-full" />
              ) : (
                <Button as="a" href="#services-title" label="Browse services" emphasis="solid" size="lg" className="rounded-full" />
              )}
              <a href={photoLink} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-white hover:underline sm:text-base">
                <MessageIcon size={18} aria-hidden="true" /> Text Carlos
              </a>
            </div>
          </div>
          <HeroComparison />
        </div>
      </section>

      <ShopProof gallery={gallery} />
      <section aria-labelledby="services-title">
        <div className="wrap py-10 lg:py-14">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <SectionHead id="services-title" title="What we install" />
            <PriceBookLink />
          </div>
          <p className="mb-6 text-ink-soft">Choose services to build one itemized estimate.</p>
          <ServiceCards />
          <nav id="preview-links" tabIndex={-1} className="preview-links" aria-label="Jump to a preview">
            <span>Preview on a car</span>
            <a href="#tint-preview">Tint</a>
            <a href="#wheels-preview">Wheels &amp; lights</a>
            <a href="#ppf-preview">Paint protection</a>
            <a href="#leather-preview">Leather &amp; heat</a>
          </nav>
        </div>
      </section>
      <UpgradePreviews gallery={gallery} />
      <SeamSection flip aria-labelledby="featured-title" className="surface-dash-light pb-12 pt-28 lg:pb-20 lg:pt-32">
        <DashboardTexture />
        <div className="wrap">
          <WorkBento ref={gallery} />
        </div>
      </SeamSection>
      <BrandStrip />
      <Faq topic="home" />
      <CallBand />
    </>
  );
}
