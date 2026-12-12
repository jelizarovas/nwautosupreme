import * as React from "react";
import { Button } from "@jel/ui";
import { Link } from "../lib/router.jsx";
import { catalogue, itemById } from "../lib/catalogue.js";
import { useQuote } from "../lib/quote.jsx";
import { linePrice, quoteDetails, stickerOptions, toggleOption } from "../lib/quote-details.js";
import { QuoteBreakdown } from "./QuoteBreakdown.jsx";
import { ChevronRightIcon } from "../icons/automotive-icons.jsx";

const previews = {
  "seats-upholstery": `Factory match ${itemById("item-02").price.short} / Front heat ${itemById("item-05").price.short}`,
  "window-tint": `Sedan ${itemById("item-10").price.short} / SUV ${itemById("item-11").price.short}`,
  "paint-protection-styling": `XPEL partial front ${itemById("item-16").price.short}`,
  electronics: `Radio ${itemById("item-19").price.short} / Alarm & start ${itemById("item-21").price.short}`,
};

const equipment = catalogue.categories.map(category => ({ ...category, options: stickerOptions(category) }));

function EquipmentRow({ category, selected, toggle }) {
  const groupId = React.useId();
  const { options, label, route } = category;
  const linkLabel = route === "/contact" ? "Contact" : "Details";
  const chosen = options.filter(option => selected.includes(option));
  const exclusive = options.filter(option => option.group);
  const active = exclusive.find(option => selected.includes(option));
  const control = option => (
    <label key={option.id} className="monroney-option">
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
    <div className="monroney-row" data-selected={chosen.length > 0 || undefined}>
      {options.length === 1 ? control(options[0]) : (
        <details>
          <summary>
            <ChevronRightIcon size={20} aria-hidden="true" />
            <span>
              <strong>{label}</strong>
              <small>{chosen.length ? chosen.map(line => line.label).join(" + ") : previews[category.id]}</small>
            </span>
          </summary>
          <div className="monroney-options">
            {exclusive.length > 0 && (
              <fieldset>
                <legend className="sr-only">{exclusive[0].group}</legend>
                {exclusive.map(control)}
                <button type="button" disabled={!active} onClick={() => toggle(active)}>
                  Clear {exclusive[0].group.toLowerCase()}
                </button>
              </fieldset>
            )}
            {options.filter(option => !option.group).map(control)}
          </div>
        </details>
      )}
      <Link to={route} className="monroney-detail-link" aria-label={`${linkLabel} for ${label}`}>
        {linkLabel}
      </Link>
    </div>
  );
}

export function WindowSticker() {
  const { openQuote } = useQuote();
  const [selected, setSelected] = React.useState([]);
  const toggle = option => setSelected(previous => toggleOption(previous, option));
  const details = quoteDetails({ lines: selected });
  const { total, from } = details;
  const requestQuote = () => {
    if (!selected.length) return openQuote();
    openQuote({ service: "Window sticker", lines: selected, total, from });
  };

  return (
    <div className="monroney-sheet">
      <div className="monroney-header">
        <strong>NW Auto Supreme</strong>
        <span>Renton, WA</span>
        <span className="monroney-barcode" aria-hidden="true" />
      </div>
      <div className="monroney-body">
        <div className="monroney-list">
          <h3>Optional equipment</h3>
          {equipment.map(category => (
            <EquipmentRow key={category.id} category={category} selected={selected} toggle={toggle} />
          ))}
        </div>
        <aside className="monroney-total" aria-label="Your estimate">
          <div>
            <div className="monroney-count">
              <h3 aria-live="polite" aria-atomic="true">{selected.length ? `${selected.length} selected` : "Your estimate"}</h3>
              {selected.length > 0 && <button type="button" onClick={() => setSelected([])}>Clear all</button>}
            </div>
            {selected.length ? <QuoteBreakdown details={details} rolling /> : (
              <div className="monroney-empty">
                <p>Select a service to add it here. You can combine options for one vehicle.</p>
                <div aria-hidden="true">Estimated total <span>–</span></div>
              </div>
            )}
          </div>
          <div className="monroney-actions">
            <Button label={selected.length ? "Quote this build" : "Get a quote"} emphasis="solid" size="lg" className="w-full justify-center rounded-md" onPress={requestQuote} />
            <p>We’ll confirm pricing for your vehicle.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
