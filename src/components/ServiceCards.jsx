import * as React from "react";
import { Button } from "@jel/ui";
import { OverlayDialog } from "@jel/ui/overlays/overlays.jsx";
import { Link, useDialogHistory } from "../lib/router.jsx";
import { servicePath } from "../lib/routes.js";
import { catalogue, itemById } from "../lib/catalogue.js";
import { STYLING_ADDONS } from "../lib/pricing.js";
import { useQuote } from "../lib/quote.jsx";
import { linePrice, quoteDetails, serviceOptions } from "../lib/quote-details.js";
import { QuoteBreakdown } from "./QuoteBreakdown.jsx";
import { ServiceArt } from "./ui.jsx";
import { CheckIcon, ChevronRightIcon } from "../icons/automotive-icons.jsx";
import seat from "./service-art/seat.svg";
import glass from "./service-art/glass.svg";
import film from "./service-art/film.svg";
import radio from "./service-art/radio.svg";
import roof from "./service-art/roof.svg";
import light from "./service-art/light.svg";
import "./ServiceCards.css";

const previews = {
  "seats-upholstery": { art: seat, target: "leather-preview", rates: [["Front heat", "item-05"], ["Factory match", "item-02"]] },
  "window-tint": { art: glass, target: "tint-preview", rates: [["Sedan", "item-10"], ["SUV", "item-11"]] },
  "paint-protection-styling": { art: film, target: "ppf-preview", rates: [["XPEL partial front", "item-16"]] },
  electronics: { art: radio, rates: [["Radio", "item-19"], ["Alarm & start", "item-21"]] },
  "convertible-tops": { art: roof, rates: [["Replacement", "item-09"]] },
  accessories: { art: light, rates: [["", "item-22"]] },
};

function ServiceOptions({ category, details, toggle, close, getQuote, onPreview }) {
  const { lines: selected, total, from, totalLabel } = details;
  const groupId = React.useId();
  const [lastChoiceId, setLastChoiceId] = React.useState(null);
  const exclusive = category.options.filter(option => option.group);
  const active = exclusive.find(option => selected.some(line => line.id === option.id));
  // Changing coverage replaces an estimate line in place, even if wheels were added later.
  const latest = selected.find(line => line.id === lastChoiceId) ?? selected.findLast(line => line.category === category.id);
  const target = STYLING_ADDONS.some(addon => addon.item === latest?.item) ? "wheels-preview" : previews[category.id]?.target;
  const control = option => (
    <label key={option.id} className="service-option">
      <input
        type={option.group ? "radio" : "checkbox"}
        name={option.group ? groupId : undefined}
        checked={selected.some(line => line.id === option.id)}
        onChange={() => {
          setLastChoiceId(option.id);
          toggle(option);
        }}
      />
      <span>{option.label}
        {option.variant && !option.label.toLowerCase().includes(option.variant.toLowerCase()) && <small>{option.variant}</small>}
      </span>
      <strong>{linePrice(option)}</strong>
    </label>
  );

  return (
    <>
      <div className="service-options">
        {exclusive.length > 0 && (
          <fieldset>
            <legend className="sr-only">{exclusive[0].group}</legend>
            {exclusive.map(control)}
            {active && <button type="button" onClick={() => toggle(active)}>Clear {active.group.toLowerCase()}</button>}
          </fieldset>
        )}
        {category.options.filter(option => !option.group).map(control)}
      </div>
      <div className="service-actions">
        {total != null && (
          <div className="flex w-full justify-between gap-2 text-sm" role="status">
            <span>{totalLabel}</span>
            <strong>{linePrice({ price: total, from })}</strong>
          </div>
        )}
        <Link to={servicePath(category.items[0])} onClick={close} className="inline-flex min-h-11 items-center gap-1 font-semibold text-accent-ink">
          Details
          <ChevronRightIcon size={16} aria-hidden="true" />
        </Link>
        {target && (
          <Link to={`/#${target}`} className="inline-flex min-h-11 items-center font-semibold text-accent-ink"
            onClick={() => onPreview(target)}>Preview</Link>
        )}
        <Button label={selected.length ? "Get a quote" : "Done"} emphasis="solid" size="lg" className="rounded-full" onPress={selected.length ? getQuote : close} />
      </div>
    </>
  );
}

export function ServiceCards() {
  const { openQuote, lines: selected, inquiryLines, add, remove, clear } = useQuote();
  const services = catalogue.categories.map(category => ({ ...category, options: serviceOptions(category) }));
  const [currentId, setCurrent] = React.useState(null);
  const current = services.find(category => category.id === currentId);
  const returnFocus = React.useRef(null);
  const toggle = option => selected.some(line => line.id === option.id) ? remove(option.id) : add([option]);
  const close = () => setCurrent(null);
  useDialogHistory(Boolean(current), close);
  const details = quoteDetails({ lines: selected });
  // The estimate also lists what the customer only asked Carlos about, so it can be removed here too.
  const requested = [...selected, ...inquiryLines];
  const picker = React.useRef(null);
  const [cleared, setCleared] = React.useState(false);
  if (cleared && requested.length > 0) setCleared(false);
  // This clears the whole request, including details and photos added in the estimate form.
  function clearAll(event) {
    clear();
    setCleared(true);
    // The estimate and this button are about to go. Keyboard users land back on the first service.
    picker.current?.querySelector(".service-card")?.focus({ preventScroll: event.detail > 0 });
  }
  function showPreview(target) {
    returnFocus.current = document.getElementById(target);
    close();
  }
  function getQuote() {
    close();
    openQuote({ returnFocus });
  }

  return (
    <div className="services-picker" ref={picker}>
      <div className="service-cards">
        {services.map(category => {
          const { art, rates } = previews[category.id] ?? {};
          const count = category.options.filter(option => selected.some(line => line.id === option.id)).length;
          return (
            <button
              key={category.id}
              className="service-card tile lift"
              type="button"
              aria-haspopup="dialog"
              data-selected={count > 0 || undefined}
              onClick={event => {
                returnFocus.current = event.currentTarget;
                setCurrent(category.id);
              }}
            >
              {art && <ServiceArt className="service-art" src={art} />}
              <strong>{category.label}</strong>
              <span className="text-ink-soft">{category.blurb}</span>
              <span className="service-rate">
                {count ? `${count} selected` : (
                  <span className="service-examples">
                    {rates?.map(([label, item]) => (
                      <span key={item}>
                        {label && `${label} `}<b>{itemById(item).price.label.replace(/^From /, "from ")}</b>
                      </span>
                    )) ?? linePrice(category.options[0])}
                  </span>
                )}
                {count ? <CheckIcon size={20} aria-hidden="true" /> : <ChevronRightIcon size={20} aria-hidden="true" />}
              </span>
            </button>
          );
        })}
      </div>
      {requested.length > 0 && (
        <aside className="service-estimate tile" aria-label="Your estimate">
          <QuoteBreakdown details={quoteDetails({ lines: requested })} rolling onRemove={remove} />
          <div className="flex flex-wrap items-center justify-end gap-4">
            <button type="button" className="min-h-11 text-sm font-semibold underline" onClick={clearAll}>Clear all</button>
            <Button
              label="Get a quote" emphasis="solid" size="lg" className="rounded-full"
              onPress={() => openQuote()}
            />
          </div>
        </aside>
      )}
      <p className="sr-only" role="status">{cleared ? "Estimate cleared." : ""}</p>
      <OverlayDialog open={Boolean(current)} onOpenChange={open => { if (!open) close(); }} returnFocus={returnFocus}
        title={current?.label || "Services"} contentProps={{ style: { "--ov-width": "31rem" } }} toolbar bodyClassName="service-dialog-body">
        {current && <ServiceOptions onPreview={showPreview} category={current} details={details} toggle={toggle} close={close} getQuote={getQuote} />}
      </OverlayDialog>
    </div>
  );
}
