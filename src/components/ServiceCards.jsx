import * as React from "react";
import { Button } from "@jel/ui";
import { OverlayDialog } from "@jel/ui/overlays/overlays.jsx";
import { Link } from "../lib/router.jsx";
import { catalogue, itemById } from "../lib/catalogue.js";
import { useQuote } from "../lib/quote.jsx";
import { linePrice, quoteDetails, serviceOptions, toggleOption } from "../lib/quote-details.js";
import { QuoteBreakdown } from "./QuoteBreakdown.jsx";
import { CATEGORY_ICONS } from "./Catalogue.jsx";
import { CheckIcon, ChevronRightIcon } from "../icons/automotive-icons.jsx";

const previews = {
  "seats-upholstery": `Front heat ${itemById("item-05").price.short} · Factory match ${itemById("item-02").price.short}`,
  "window-tint": `Sedan ${itemById("item-10").price.short} · SUV ${itemById("item-11").price.short}`,
  "paint-protection-styling": `XPEL partial front ${itemById("item-16").price.short}`,
  electronics: `Radio ${itemById("item-19").price.short} · Alarm & start ${itemById("item-21").price.short}`,
};

const services = catalogue.categories.map(category => ({ ...category, options: serviceOptions(category) }));

function ServiceOptions({ category, details, toggle, close, viewEstimate }) {
  const { lines: selected, total, from, totalLabel } = details;
  const groupId = React.useId();
  const exclusive = category.options.filter(option => option.group);
  const active = exclusive.find(option => selected.includes(option));
  const control = option => (
    <label key={option.id} className="service-option">
      <input
        type={option.group ? "radio" : "checkbox"}
        name={option.group ? groupId : undefined}
        checked={selected.includes(option)}
        onChange={() => toggle(option)}
      />
      <span>{option.label}</span>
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
        <Link to={category.route} onClick={close} className="inline-flex min-h-11 items-center gap-1 font-semibold text-accent-ink">
          {category.route === "/contact" ? "Contact" : "Details"}
          <ChevronRightIcon size={16} aria-hidden="true" />
        </Link>
        <Button label={selected.length ? "View estimate" : "Done"} emphasis="solid" size="lg" className="rounded-full" onPress={selected.length ? viewEstimate : close} />
      </div>
    </>
  );
}

export function ServiceCards() {
  const { openQuote } = useQuote();
  const [selected, setSelected] = React.useState([]);
  const [current, setCurrent] = React.useState(null);
  const estimate = React.useRef(null);
  const review = React.useRef(false);
  const toggle = option => setSelected(previous => toggleOption(previous, option));
  const close = () => setCurrent(null);
  const details = quoteDetails({ lines: selected });
  function viewEstimate() {
    review.current = true;
    close();
  }
  function returnFocus() {
    if (!review.current) return;
    review.current = false;
    estimate.current?.scrollIntoView({ block: "nearest" });
    return estimate.current;
  }

  return (
    <div className="services-picker">
      <div className="service-cards">
        {services.map(category => {
          const Icon = CATEGORY_ICONS[category.id];
          const count = category.options.filter(option => selected.includes(option)).length;
          return (
            <button
              key={category.id}
              className="service-card tile lift"
              type="button"
              aria-haspopup="dialog"
              data-selected={count > 0 || undefined}
              onClick={() => setCurrent(category)}
            >
              <span className="service-card-icons">
                <Icon size={40} aria-hidden="true" />
                {count ? <CheckIcon size={22} aria-hidden="true" /> : <ChevronRightIcon size={22} aria-hidden="true" />}
              </span>
              <strong>{category.label}</strong>
              <span className="text-ink-soft">{category.blurb}</span>
              <span className="service-rate">{count ? `${count} selected` : previews[category.id] ?? linePrice(category.options[0])}</span>
            </button>
          );
        })}
      </div>
      {selected.length > 0 && (
        <aside ref={estimate} tabIndex={-1} className="service-estimate tile" aria-label="Your estimate">
          <QuoteBreakdown details={details} rolling />
          <div className="flex flex-wrap items-center justify-end gap-4">
            <button type="button" className="min-h-11 text-sm font-semibold underline" onClick={() => setSelected([])}>Clear all</button>
            <Button
              label="Get a quote" emphasis="solid" size="lg" className="rounded-full"
              onPress={() => openQuote({ service: "Selected services", lines: selected, total: details.total, from: details.from })}
            />
          </div>
        </aside>
      )}
      <OverlayDialog open={Boolean(current)} onOpenChange={open => { if (!open) close(); }} title={current?.label || "Services"} toolbar bodyClassName="service-dialog-body" returnFocus={returnFocus}>
        {current && <ServiceOptions category={current} details={details} toggle={toggle} close={close} viewEstimate={viewEstimate} />}
      </OverlayDialog>
    </div>
  );
}
