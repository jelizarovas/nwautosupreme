import * as React from "react";
import { Button } from "@jel/ui";
import { catalogue, itemById } from "../lib/catalogue.js";
import { HEAT_ADDONS, LEATHER_TIERS, leatherQuote } from "../lib/pricing.js";
import { money } from "../lib/catalogue-format.js";
import { useQuote } from "../lib/quote.jsx";
import { Price } from "./ui.jsx";
import { CheckIcon, LeatherStitchIcon, WarrantyRibbonIcon } from "../icons/automotive-icons.jsx";
import { BeforeAfterSlider } from "./BeforeAfter.jsx";
import { PAIRS } from "../lib/before-after-pairs.js";
import leatherFactoryAfter from "../assets/studio/leather-factory-after.webp";
import leatherOemAfter from "../assets/studio/leather-oem-after.webp";
import diamondSwatch from "../assets/studio/leather-diamond-swatch.webp";
import factorySwatch from "../assets/studio/leather-factory-swatch.webp";
import oemSwatch from "../assets/studio/leather-oem-swatch.webp";

const LEATHER_PAIR = PAIRS.find(pair => pair.id === "leather");

const LEATHER_FINISH_SLIDES = [
  {
    id: "diamond",
    label: "Custom diamond",
    swatch: diamondSwatch,
    src: LEATHER_PAIR.after.src,
    alt: "Black seats with diamond-quilted inserts and contrast stitching",
    scope: "Quilted inserts with contrast stitching in Alea Italian leather.",
  },
  {
    id: "factory",
    label: "Factory match",
    swatch: factorySwatch,
    src: leatherFactoryAfter,
    alt: "Charcoal seats with perforated inserts and matching seams",
    scope: "Alea Italian leather cut to the original seat pattern.",
  },
  {
    id: "oem",
    label: "OEM front",
    swatch: oemSwatch,
    src: leatherOemAfter,
    alt: "Smooth black front seat covers with tonal stitching",
    scope: "OEM replacement covers for the two front seats only.",
  },
];

const HEAT_SHORT = {
  front: "Front",
  rear: "Rear",
};

function SeatElement() {
  return (
    <svg className="dash-heat-icon" aria-hidden="true" width="34" height="40" viewBox="0 0 34 40" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="10" y="1.5" width="14" height="5" rx="2" />
      <path d="M9 7Q5 7 5 12L4 25Q1 29 2 35Q2 38 6 38H28Q32 38 32 35Q33 29 30 25L29 12Q29 7 25 7ZM4 25H30M10 8 9 25 7 37M24 8 25 25 27 37" />
      <path className="dash-element" d="M13 11h7a1.7 1.7 0 0 1 0 3.4h-6a1.7 1.7 0 0 0 0 3.4h6a1.7 1.7 0 0 1 0 3.4h-7M12 29h9a2 2 0 0 1 0 4h-9" />
    </svg>
  );
}

export function LeatherBuilder() {
  const { openQuote, lines } = useQuote();
  const cover = LEATHER_TIERS.find(option => lines.some(line => line.item === option.item));
  const heat = HEAT_ADDONS.filter(option => lines.some(line => line.item === option.item)).map(option => option.id).join(",");
  const initial = cover?.id ?? (heat ? "existing" : "factory");
  const [tier, setTier] = React.useState(initial);
  const [addons, setAddons] = React.useState(heat.split(",").filter(Boolean));
  React.useEffect(() => {
    setTier(initial);
    setAddons(heat.split(",").filter(Boolean));
  }, [initial, cover?.id, heat]);
  const finishName = React.useId();
  const finish = LEATHER_FINISH_SLIDES.find(slide => slide.id === tier);
  const quote = leatherQuote(catalogue, { tier, addons });
  const toggle = id => setAddons(list => (list.includes(id) ? list.filter(entry => entry !== id) : [...list, id]));

  const screenChin = (
    <span className="dash-status">
      <LeatherStitchIcon size={18} />
      {finish?.label}
    </span>
  );

  return (
    <div className="grid items-center gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-10">
      {!finish ? (
        <figure className="dash-screen-frame heat-only">
          <img src={LEATHER_PAIR.before.src} alt="A cloth interior with the original upholstery" loading="lazy" width="1344" height="756" />
          <figcaption>Heat goes under your existing upholstery.</figcaption>
        </figure>
      ) : <BeforeAfterSlider
        pair={LEATHER_PAIR}
        afterSlides={LEATHER_FINISH_SLIDES}
        afterId={tier}
        initialCut={28}
        hideCaption
        chin={screenChin}
        className="dash-screen-frame"
      />}

      <div className="dash-controls flex min-w-0 flex-col gap-4 lg:gap-5">
        <fieldset className="min-w-0">
          <legend className="dash-group-label">Leather finish</legend>
          <div className="dash-switch-bank dash-finishes grid grid-cols-3 gap-1.5">
            {LEATHER_TIERS.map(entry => {
              const active = tier === entry.id;
              const slide = LEATHER_FINISH_SLIDES.find(option => option.id === entry.id);
              const price = money(itemById(entry.item).price.amount);
              return (
                <label key={entry.id} className="dash-key" data-active={active ? "" : undefined}>
                  <input className="sr-only" type="radio" name={finishName} value={entry.id} checked={active} onChange={() => setTier(entry.id)}
                    onFocus={event => {
                      if (event.currentTarget.matches(":focus-visible")) {
                        event.currentTarget.closest("label").scrollIntoView({ block: "nearest", behavior: "instant" });
                      }
                    }} />
                  <span className="dash-swatch">
                    <img src={slide.swatch} alt="" width="176" height="96" decoding="async" loading="lazy" />
                    {active && <CheckIcon size={20} />}
                  </span>
                  <span className="dash-key-title">{slide.label}</span>
                  <span className="dash-key-price">{entry.from ? `from ${price}` : price}</span>
                </label>
              );
            })}
          </div>
          <label className="heat-choice">
            <input type="radio" name={finishName} value="existing" checked={!finish} onChange={() => {
              setTier("existing");
              if (!addons.length) setAddons(["front"]);
            }} />
            Keep my upholstery (heat only)
          </label>
          {finish && <p className="mt-1 text-sm text-muted-foreground">{finish.scope}</p>}
        </fieldset>

        <fieldset className="min-w-0">
          <legend className="dash-group-label">Heated seats</legend>
          <div className="dash-switch-bank grid grid-cols-2 gap-1.5">
            {HEAT_ADDONS.map(addon => {
              const on = addons.includes(addon.id);
              const item = itemById(addon.item);
              return (
                <button
                  key={addon.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(addon.id)}
                  className="dash-key dash-key-heat"
                  data-on={on ? "" : undefined}
                >
                  <SeatElement />
                  <span className="dash-key-title">{HEAT_SHORT[addon.id] || addon.label}</span>
                  <span className="dash-heat-state" aria-hidden="true">{on ? "On" : "Off"}</span>
                  <span className="dash-key-price">{addon.from ? "from " : "+"}{money(item.price.amount)}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
            <WarrantyRibbonIcon className="shrink-0" size={16} />
            Front heat: 3-year or 36,000-mile warranty.
          </p>
        </fieldset>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <div className="flex flex-[1_1_12rem] flex-col gap-1">
            {quote.lines.length ? <Price amount={quote.total} from={quote.from} className="text-4xl sm:text-5xl" live /> : <strong>Choose front or rear heat</strong>}
            <span className="text-sm text-muted-foreground">{quote.lines.map(line => line.label).join(" + ")}</span>
          </div>
          <Button
            label={cover || heat ? "Update estimate" : "Add to estimate"}
            disabled={!quote.lines.length}
            emphasis="solid"
            size="lg"
            className="rounded-full"
            onPress={() => openQuote({
              picks: quote.lines.map(line => ({ id: line.item })),
              replace: [...LEATHER_TIERS, ...HEAT_ADDONS].map(option => option.item),
            })}
          />
        </div>
      </div>
    </div>
  );
}
