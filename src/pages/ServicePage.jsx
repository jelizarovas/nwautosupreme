import { Button, cn } from "@jel/ui";
import { useQuote } from "../lib/quote.jsx";
import { categoryById, itemById } from "../lib/catalogue.js";
import { BUSINESS, SMS, TEL } from "../lib/contact.js";
import { SectionHead } from "../components/ui.jsx";
import { ItemGrid } from "../components/Catalogue.jsx";
import { BeforeAfterStudio } from "../components/BeforeAfter.jsx";
import { TintSimulator } from "../components/TintSimulator.jsx";
import { LeatherBuilder } from "../components/LeatherBuilder.jsx";
import { PpfEstimator } from "../components/PpfEstimator.jsx";
import { CallBand, Faq } from "../components/Blocks.jsx";
import { BodyLine, FritDivider, StitchSeam } from "../components/Dividers.jsx";
import {
  CarAudioIcon, CheckIcon, ConvertibleTopIcon, GaugeSparkIcon, HeatedSeatIcon, LeatherStitchIcon,
  MessageIcon, PhoneIcon, ShieldPpfIcon, WarrantyRibbonIcon, WheelRimIcon, WindowTintIcon,
} from "../icons/automotive-icons.jsx";
import leatherAfter from "../assets/studio/leather-after.jpg";
import tintAfter from "../assets/studio/tint-after.jpg";
import wheelAfter from "../assets/studio/wheel-after.jpg";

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
    title: "Italian leather from $1,499. Heated seats $699.",
    lede: "Alea top-grain leather, cut and sewn for your seats.",
    hero: { src: leatherAfter, alt: "Pickup front seats in black Alea leather with diamond stitching" },
    quote: "item-01",
    points: [
      { icon: LeatherStitchIcon, text: "Custom designs like diamond stitch from $2,199" },
      { icon: HeatedSeatIcon, text: "Rear heated seats from $999" },
      { icon: WarrantyRibbonIcon, text: "3 yr / 36,000 mi warranty on heat" },
      { icon: CheckIcon, text: "Seat repair from $399, free estimate" },
    ],
    tool: { title: "Build your interior", Component: LeatherBuilder, surface: "leather" },
    pair: "leather",
  },
  "window-tint": {
    title: "Full tint. $399 sedan. $499 SUV.",
    lede: "Every side and rear window in metalized Global Express film, 5% to 50%.",
    hero: { src: tintAfter, alt: "Silver sedan with dark tinted side and rear windows" },
    quote: "item-10",
    points: [
      { icon: WarrantyRibbonIcon, text: "Lifetime warranty" },
      { icon: CheckIcon, text: "35% is WA front legal" },
      { icon: WindowTintIcon, text: "Front sides from $179" },
      { icon: WindowTintIcon, text: "Visor strip $129" },
    ],
    tool: { title: "Preview window tint", Component: TintSimulator, surface: "glass" },
    pair: "tint",
  },
  "paint-protection": {
    title: "XPEL from $799. Rock chips stop at the film.",
    lede: "Clear XPEL film on the front end. Add smoked tail lights and gloss black wheels in the same visit.",
    hero: { src: wheelAfter, alt: "White coupe wheel in gloss black with a blue brake caliper" },
    quote: "item-16",
    points: [
      { icon: ShieldPpfIcon, text: "Full hood and fenders from $1,295" },
      { icon: GaugeSparkIcon, text: "Smoked tail lights from $399" },
      { icon: WheelRimIcon, text: "Gloss black wheels $899" },
    ],
    tool: { title: "Price your protection", Component: PpfEstimator, surface: "bodywork" },
    pair: "wheels",
  },
  electronics: {
    title: "New radio from $699. Remote start $699.",
    lede: "Head units, headrest screens, alarms, and remote start, installed in Renton.",
    quote: "item-19",
    points: [
      { icon: CarAudioIcon, text: "Kenwood, JVC, Boss, AudioControl" },
      { icon: GaugeSparkIcon, text: "Soundstream 9\" headrest screens from $899" },
      { icon: CheckIcon, text: "Universal-fit screens" },
    ],
  },
  "convertible-tops": {
    title: "A new convertible top from $3,499.",
    lede: "Cut from factory-original patterns, so it fits like the day the car was built.",
    quote: "item-09",
    points: [
      { icon: CheckIcon, text: "All makes, models and years" },
      { icon: ConvertibleTopIcon, text: "Tops and accessories" },
      { icon: MessageIcon, text: "Text a photo for a price" },
    ],
  },
};

export function ServicePage({ route }) {
  const { openQuote } = useQuote();
  const page = PAGES[route.id];
  const category = categoryById(route.category);
  const quoteItem = itemById(page.quote);
  const Tool = page.tool?.Component;
  const surface = page.tool ? TOOL_SURFACES[page.tool.surface] : null;

  return (
    <>
      <section aria-labelledby="service-title" className={cn("wrap pt-8 lg:pt-14", surface?.roomy ? "pb-24 lg:pb-28" : "pb-16 lg:pb-24")}>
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
              <Button label="Get a quote" emphasis="solid" size="lg" className="rounded-full" onPress={() => openQuote({ service: quoteItem.quoteLabel })} />
              <Button as="a" href={TEL} label={`Call ${BUSINESS.phone}`} emphasis="soft" tone="neutral" size="lg" icon={PhoneIcon} className="rounded-full" />
              <Button as="a" href={SMS} label="Text a photo" emphasis="quiet" showLabel size="lg" icon={MessageIcon} className="rounded-full" />
            </div>
          </div>
          {page.hero && (
            <div className="overflow-hidden rounded-media">
              <img src={page.hero.src} alt={page.hero.alt} width={1344} height={756} fetchPriority="high" decoding="async" className="aspect-[16/10] w-full object-cover" />
            </div>
          )}
        </div>
      </section>

      {Tool && (
        <>
          {surface.before}
          <section aria-labelledby="tool-title" className={surface.className}>
            {surface.insetBefore}
            <div className={cn("wrap relative z-[1]", page.tool.kind === "glass" ? "pb-28 pt-48 lg:pb-36 lg:pt-56" : "py-20 lg:py-28")}>
              {page.tool.kind === "glass" ? (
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

      <section aria-labelledby="prices-title" className={cn("wrap pb-20 lg:pb-28", surface?.roomy ? "pt-28 lg:pt-32" : "pt-20 lg:pt-28")}>
        <SectionHead id="prices-title" title="Prices" className="mb-8" />
        <ItemGrid items={category.items} showCategory={false} />
      </section>

      {page.pair && (
        <section aria-labelledby="pair-title" className="wrap pb-20 lg:pb-28">
          <SectionHead id="pair-title" title="Before and after" className="mb-8" />
          <div className="max-w-[64rem]">
            <BeforeAfterStudio only={[page.pair]} initial={page.pair} showPicker={false} />
          </div>
        </section>
      )}

      <Faq topic={route.id} />
      <CallBand />
    </>
  );
}
