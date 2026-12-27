import { Button, cn } from "@jel/ui";
import { useQuote, useServiceRequest } from "../lib/quote.jsx";
import { buildingFilmId } from "../lib/quote-details.js";
import { BUSINESS, TEL } from "../lib/contact.js";
import { SectionHead, ServiceArt } from "../components/ui.jsx";
import { ItemGrid } from "../components/Catalogue.jsx";
import { BeforeAfterStudio } from "../components/BeforeAfter.jsx";
import { TintSimulator } from "../components/TintSimulator.jsx";
import { LeatherBuilder } from "../components/LeatherBuilder.jsx";
import { PpfEstimator } from "../components/PpfEstimator.jsx";
import { CallBand, Faq } from "../components/Blocks.jsx";
import { BodyLine, FritDivider, StitchSeam } from "../components/Dividers.jsx";
import {
  CarAudioIcon, CheckIcon, ChevronRightIcon, ConvertibleTopIcon, GaugeSparkIcon, HeatedSeatIcon, LeatherStitchIcon,
  MessageIcon, PhoneIcon, ShieldPpfIcon, WarrantyRibbonIcon, WheelRimIcon, WindowTintIcon,
} from "../icons/automotive-icons.jsx";
import leatherAfter from "../assets/studio/leather-factory-after.webp";
import audio from "../components/service-art/radio.svg";
import convertible from "../components/service-art/roof.svg";
import ppf from "../components/service-art/film.svg";
import tintAfter from "../assets/studio/tint-after.webp";

// The tool band's material, and the divider that opens and closes it.
const TOOL_SURFACES = {
  // The frit dots fade inward into the smoked glass from both the top and bottom edges.
  glass: { className: "studio-dark surface-glass", insetBefore: <FritDivider flip className="divider-frit-inset" />, after: <FritDivider />, roomy: true },
  leather: { className: "bg-surface-2 surface-leather", before: <StitchSeam from="base" to="surface" />, after: <StitchSeam from="surface" to="base" /> },
  bodywork: { className: "bg-surface-2 surface-bodywork", before: <BodyLine from="base" to="surface" />, after: <BodyLine flip from="surface" to="base" /> },
};

// Each service page: a headline offer, the facts not already in it, the interactive tool, the real price list.
const PAGES = {
  "leather-seats": {
    title: "Factory-match leather for $1,499.",
    lede: "Keep your original seat pattern in Alea Italian leather, or choose a custom stitch. Add heat to both front seats for $699.",
    hero: { src: leatherAfter, alt: "Factory-style leather seats with perforated inserts" },
    points: [
      { icon: LeatherStitchIcon, text: "Custom designs like diamond stitch from $2,199" },
      { icon: HeatedSeatIcon, text: "Rear heated seats from $999" },
      { icon: WarrantyRibbonIcon, text: "Front heat warranty: 3 years or 36,000 miles" },
      { icon: CheckIcon, text: "Seat repair from $399, free estimate" },
    ],
    tool: { title: "Build your interior", Component: LeatherBuilder, surface: "leather" },
    pair: "leather",
  },
  "window-tint": {
    title: "Full window tint from $399.",
    lede: "Side and rear windows in Global Express film. $399 for a sedan or $499 for an SUV.",
    hero: { src: tintAfter, alt: "Silver sedan with dark tinted side and rear windows" },
    points: [
      { icon: WarrantyRibbonIcon, text: "Lifetime warranty" },
      { icon: CheckIcon, text: "Five shades from 5% to 50%" },
      { icon: WindowTintIcon, text: "Front sides from $179" },
      { icon: WindowTintIcon, text: "Visor strip $129" },
    ],
    tool: { title: "Preview window tint", Component: TintSimulator, surface: "glass" },
    pair: "tint",
  },
  "paint-protection": {
    title: "XPEL paint protection from $799.",
    lede: "Partial front film covers the leading edge of the hood and fenders, mirrors, door edges and door cups. Compare coverage on the car below.",
    hero: { src: ppf, alt: "A sheet of paint protection film being fitted to a car hood", art: true },
    points: [
      { icon: ShieldPpfIcon, text: "Full hood and fenders from $1,295" },
      { icon: GaugeSparkIcon, text: "Smoked tail lights from $399" },
      { icon: WheelRimIcon, text: "Gloss black wheels $899" },
    ],
    tool: { title: "Compare coverage", Component: PpfEstimator, surface: "bodywork" },
    pair: "wheels",
  },
  electronics: {
    title: "Radios, screens and remote start.",
    lede: "Radio upgrades start at $699. An alarm with remote start costs $699. We install both in Renton.",
    hero: { src: audio, alt: "In-dash stereo with a graphic equalizer and rotary controls", art: true },
    points: [
      { icon: CarAudioIcon, text: "Kenwood, JVC, Boss, AudioControl" },
      { icon: GaugeSparkIcon, text: "Two 9\" Soundstream headrest screens from $899" },
    ],
  },
  "convertible-tops": {
    title: "A new convertible top from $3,499.",
    lede: "We use the original factory pattern to match your top. Send Carlos a photo to check the fit for your convertible.",
    hero: { src: convertible, alt: "A fabric convertible top aligned above a two-seat roadster", art: true },
    points: [
      { icon: CheckIcon, text: "All makes, models and years" },
      { icon: ConvertibleTopIcon, text: "Tops and accessories" },
    ],
  },
};

export function ServicePage({ route, category }) {
  const { lines, openQuote } = useQuote();
  const page = PAGES[route.id];
  const single = category.items.length === 1;
  const { startRequest, photoLink, adding } = useServiceRequest(category);
  const quoteLabel = !lines.length ? "Get a quote" : adding ? "Add to estimate" : "My estimate";
  const Tool = page.tool?.Component;
  const surface = page.tool ? TOOL_SURFACES[page.tool.surface] : null;

  return (
    <>
      <section aria-labelledby="service-title" className={cn("wrap pt-8 lg:pt-14", Tool ? "pb-12 lg:pb-16" : "pb-4 lg:pb-6")}>
        <div className={page.hero ? "grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-14" : "grid gap-10"}>
          <div className="flex flex-col gap-6">
            <SectionHead as="h1" id="service-title" eyebrow={route.label} title={page.title} lede={page.lede} />
            <ul className="m-0 grid list-none gap-x-8 gap-y-2.5 p-0 sm:grid-cols-2">
              {page.points.map(point => (
                <li key={point.text} className="flex items-center gap-3 text-ink-soft">
                  <point.icon size={20} className="shrink-0 text-accent-ink" aria-hidden="true" />{point.text}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-3">
              <Button label={quoteLabel} emphasis="solid" size="lg" className="rounded-full" onPress={startRequest} />
              <Button as="a" href={TEL} label={`Call ${BUSINESS.phone}`} emphasis="soft" tone="neutral" size="lg" icon={PhoneIcon} className="rounded-full" />
              <Button as="a" href={photoLink} label="Text a photo" emphasis="quiet" showLabel size="lg" icon={MessageIcon} className="rounded-full" />
            </div>
            {route.id === "window-tint" && (
              <button type="button" aria-haspopup="dialog" className="inline-flex min-h-11 w-fit items-center gap-1 text-sm font-semibold text-accent-ink hover:underline"
                onClick={() => openQuote({ category: category.id, picks: [{ id: buildingFilmId }] })}>
                Get a quote for home or business film <ChevronRightIcon size={16} aria-hidden="true" />
              </button>
            )}
          </div>
          <figure className={page.hero.art ? "service-illustration" : "service-photo"}>
            {page.hero.art ? (
              <ServiceArt src={page.hero.src} alt={page.hero.alt} fetchPriority="high" decoding="async" />
            ) : (
              <>
                <img src={page.hero.src} alt={page.hero.alt} width={1344} height={756} fetchPriority="high" decoding="async" />
                <figcaption>Simulated preview</figcaption>
              </>
            )}
          </figure>
        </div>
      </section>

      {Tool && (
        <>
          {surface.before}
          <section aria-labelledby="tool-title" className={surface.className}>
            {surface.insetBefore}
            <div className={cn("wrap relative z-[1]", surface.roomy ? "pb-10 pt-9 md:pb-16 md:pt-36" : "py-14 lg:py-20")}>
              {surface.roomy ? (
                <Tool headingId="tool-title" heading={page.tool.title} />
              ) : (
                <>
                  <SectionHead id="tool-title" title={page.tool.title} className="mb-8" />
                  <Tool />
                </>
              )}
            </div>
          </section>
          {surface.after}
        </>
      )}

      {single ? <CallBand category={category} /> : <section aria-labelledby="prices-title" className={cn("wrap", Tool ? "pt-16 pb-20 lg:pt-20 lg:pb-28" : "pt-8 pb-4 lg:pt-10")}>
        <SectionHead id="prices-title" title="Prices" className="mb-8" />
        <ItemGrid items={category.items} showCategory={false} />
      </section>}

      {page.pair && (
        <section aria-labelledby="pair-title" className="wrap pb-20 lg:pb-28">
          <SectionHead id="pair-title" title="Before and after" className="mb-8" />
          <div className="max-w-[64rem]">
            <BeforeAfterStudio only={[page.pair]} initial={page.pair} showPicker={false} />
          </div>
        </section>
      )}

      <Faq topic={route.id} />
      {!single && <CallBand category={category} />}
    </>
  );
}
