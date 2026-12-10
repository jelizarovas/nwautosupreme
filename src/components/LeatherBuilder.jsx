import * as React from "react";
import { Button } from "@jel/ui";
import { catalogue, itemById } from "../lib/catalogue.js";
import { HEAT_ADDONS, LEATHER_TIERS, leatherQuote } from "../lib/pricing.js";
import { money } from "../lib/catalogue-format.js";
import { useQuote } from "../lib/quote.jsx";
import { Price } from "./ui.jsx";
import { HeatedSeatIcon, LeatherStitchIcon, WarrantyRibbonIcon } from "../icons/automotive-icons.jsx";
import { BeforeAfterSlider } from "./BeforeAfter.jsx";
import { PAIRS } from "../lib/before-after-pairs.js";
import leatherFactoryAfter from "../assets/studio/leather-factory-after.jpg";
import leatherOemAfter from "../assets/studio/leather-oem-after.jpg";

const LEATHER_PAIR = PAIRS.find(pair => pair.id === "leather");

const LEATHER_FINISH_SLIDES = [
  {
    id: "diamond",
    src: LEATHER_PAIR.after.src,
    alt: "The same seats in black Alea leather with diamond stitching",
    shortCaption: "Custom diamond stitch in black Alea leather.",
  },
  {
    id: "factory",
    src: leatherFactoryAfter,
    alt: "The same seats in factory-matched charcoal Italian leather with perforated inserts",
    shortCaption: "Factory-matched charcoal leather with perforated inserts.",
  },
  {
    id: "oem",
    src: leatherOemAfter,
    alt: "The same front seats in smooth jet-black OEM-style pleated leather",
    shortCaption: "OEM front seats in smooth black Italian leather.",
  },
];

const TIER_SHORT = {
  diamond: "Custom diamond",
  factory: "Factory match",
  oem: "OEM front",
};

const TIER_SCOPE = {
  diamond: "Front and rear rows, custom stitch and color.",
  factory: "Front and rear rows, factory-matched pattern.",
  oem: "Front two seats only, factory OEM pattern.",
};

const HEAT_SHORT = {
  front: "Front",
  rear: "Rear",
};

export function LeatherBuilder() {
  const { openQuote } = useQuote();
  const [tier, setTier] = React.useState("diamond");
  const [addons, setAddons] = React.useState(["front"]);
  const tierRefs = React.useRef([]);
  const quote = leatherQuote(catalogue, { tier, addons });
  const toggle = id => setAddons(list => (list.includes(id) ? list.filter(entry => entry !== id) : [...list, id]));

  const onTierKeyDown = (event, index) => {
    const dir = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    if (!dir) return;
    event.preventDefault();
    const nextIndex = (index + dir + LEATHER_TIERS.length) % LEATHER_TIERS.length;
    setTier(LEATHER_TIERS[nextIndex].id);
    tierRefs.current[nextIndex]?.focus();
  };

  const screenChin = (
    <div className="dash-screen-chin">
      <span className="dash-status">
        <LeatherStitchIcon size={15} aria-hidden="true" />
        <span>Italian top-grain leather</span>
      </span>
      {quote.heated && (
        <span className="dash-status dash-status-heat">
          <WarrantyRibbonIcon size={15} aria-hidden="true" />
          <span>3 yr / 36k mi heat warranty</span>
        </span>
      )}
    </div>
  );

  return (
    <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-10">
      <BeforeAfterSlider
        pair={LEATHER_PAIR}
        afterSlides={LEATHER_FINISH_SLIDES}
        afterId={tier}
        initialCut={28}
        hideCaption
        chin={screenChin}
        className="dash-screen-frame"
      />

      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2" role="radiogroup" aria-labelledby="leather-tier-label">
          <span id="leather-tier-label" className="dash-group-label">
            Leather finish
          </span>
          <div className="dash-switch-bank grid grid-cols-1 gap-1.5 sm:grid-cols-3">
            {LEATHER_TIERS.map((entry, index) => {
              const active = tier === entry.id;
              const price = money(itemById(entry.item).price.amount);
              return (
                <button
                  key={entry.id}
                  ref={el => { tierRefs.current[index] = el; }}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setTier(entry.id)}
                  onKeyDown={event => onTierKeyDown(event, index)}
                  className="dash-key"
                  data-active={active ? "" : undefined}
                >
                  <span className="dash-led dash-led-blue" aria-hidden="true" />
                  <span className="dash-key-title">{TIER_SHORT[entry.id] || entry.label}</span>
                  <span className="dash-key-price">{entry.from ? `from ${price}` : price}</span>
                </button>
              );
            })}
          </div>
          <p className="m-0 text-sm text-muted-foreground">{TIER_SCOPE[tier]}</p>
        </div>

        <div className="flex flex-col gap-2" role="group" aria-labelledby="heat-label">
          <span id="heat-label" className="dash-group-label">
            Heated seats
          </span>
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
                  <div className="flex w-full items-center justify-between gap-2">
                    <HeatedSeatIcon size={18} aria-hidden="true" className="dash-heat-icon" />
                    <span className="flex items-center gap-1.5">
                      {on && <span className="dash-heat-state">On</span>}
                      <span className="dash-led dash-led-amber" aria-hidden="true" />
                    </span>
                  </div>
                  <div className="flex w-full items-baseline justify-between gap-2">
                    <span className="dash-key-title">{HEAT_SHORT[addon.id] || addon.label}</span>
                    <span className="dash-key-price">+{addon.from ? "from " : ""}{money(item.price.amount)}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4 border-t border-white/10 pt-5">
          <div className="flex flex-col gap-1">
            <Price amount={quote.total} from={quote.from} reserveFrom className="text-4xl sm:text-5xl" live />
            <span className="text-sm text-muted-foreground">{quote.lines.map(line => line.label).join(" + ")}</span>
          </div>
          <Button
            label="Quote"
            emphasis="solid"
            size="lg"
            className="rounded-full"
            onPress={() => openQuote({ service: quote.service, notes: quote.notes })}
          />
        </div>
      </div>
    </div>
  );
}
