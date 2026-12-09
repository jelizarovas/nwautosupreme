import * as React from "react";
import { Button } from "@jel/ui";
import { Link } from "../lib/router.jsx";
import { itemById } from "../lib/catalogue.js";
import { money } from "../lib/catalogue-format.js";
import { useQuote } from "../lib/quote.jsx";
import { Price } from "./ui.jsx";
import { ChevronRightIcon } from "../icons/automotive-icons.jsx";

const EQUIPMENT = [
  {
    id: "leather",
    path: "/services/leather-seats",
    title: "Leather and heated seats",
    detail: "Alea Italian leather, diamond stitch, seat repair, and carbon-fiber heat.",
    item: "item-03",
    from: true,
    quoteLabel: "Alea leather & heated seats",
  },
  {
    id: "tint",
    path: "/services/window-tint",
    title: "Window tint",
    detail: "Global Express film in five shades, backed by a lifetime warranty.",
    item: "item-10",
    from: false,
    quoteLabel: "Window tint",
  },
  {
    id: "xpel",
    path: "/services/paint-protection",
    title: "XPEL and styling",
    detail: "Clear paint protection film, smoked tail lights, and gloss-black wheel paint.",
    item: "item-16",
    from: true,
    quoteLabel: "XPEL paint protection & styling",
  },
  {
    id: "electronics",
    path: "/services/electronics",
    title: "Electronics",
    detail: "Kenwood, JVC, and AudioControl audio, headrest screens, and remote starts.",
    item: null,
    from: false,
    quoteLabel: "Car audio & electronics",
  },
  {
    id: "tops",
    path: "/services/convertible-tops",
    title: "Convertible tops",
    detail: "Factory-original patterns fitted cleanly for modern and classic tops.",
    item: null,
    from: false,
    quoteLabel: "Convertible top replacement",
  },
  {
    id: "accessories",
    path: "/contact",
    title: "Truck and car accessories",
    detail: "Nerf bars, bed covers, and LED lighting ordered to fit your vehicle.",
    item: null,
    from: false,
    quoteLabel: "Truck & car accessories",
  },
];

export function WindowSticker() {
  const { openQuote } = useQuote();
  const [selected, setSelected] = React.useState(["leather", "tint"]);

  const toggle = id => {
    setSelected(list => (list.includes(id) ? list.filter(entry => entry !== id) : [...list, id]));
  };

  const chosen = EQUIPMENT.filter(entry => selected.includes(entry.id));
  const priced = chosen
    .map(entry => ({ ...entry, amount: entry.item ? itemById(entry.item)?.price?.amount ?? 0 : 0 }))
    .filter(entry => entry.amount > 0);
  const quoteOnlyCount = chosen.length - priced.length;
  const total = priced.reduce((sum, entry) => sum + entry.amount, 0);
  const hasFrom = priced.some(entry => entry.from) || quoteOnlyCount > 0;

  const handleQuote = () => {
    if (!chosen.length) {
      openQuote();
      return;
    }
    const labels = chosen.map(entry => entry.quoteLabel);
    openQuote({
      service: labels[0],
      notes: `Window sticker build: ${labels.join(" + ")}${total > 0 ? ` (starting around ${money(total)})` : ""}.`,
    });
  };

  return (
    <div className="monroney-sheet">
      <span className="monroney-tape monroney-tape-tl" aria-hidden="true" />
      <span className="monroney-tape monroney-tape-tr" aria-hidden="true" />
      <span className="monroney-tape monroney-tape-bl" aria-hidden="true" />
      <span className="monroney-tape monroney-tape-br" aria-hidden="true" />

      <div className="monroney-header">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="monroney-shop">NW Auto Supreme</span>
          <span className="monroney-city">Renton, WA</span>
        </div>
        <span className="monroney-tag">Optional equipment</span>
      </div>

      <div className="monroney-body">
        <div className="monroney-list" role="group" aria-label="Optional equipment services">
          {EQUIPMENT.map(entry => {
            const checked = selected.includes(entry.id);
            const amount = entry.item ? itemById(entry.item)?.price?.amount : null;
            return (
              <div
                key={entry.id}
                className="monroney-row"
                data-checked={checked ? "" : undefined}
              >
                <label className="monroney-check-area">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggle(entry.id)}
                    className="sr-only"
                  />
                  <span className="monroney-box" aria-hidden="true">
                    {checked && <span className="monroney-mark">✓</span>}
                  </span>
                  <span className="monroney-copy">
                    <span className="monroney-name">{entry.title}</span>
                    <span className="monroney-desc">{entry.detail}</span>
                  </span>
                </label>

                <span className="monroney-dots" aria-hidden="true" />

                <div className="monroney-right">
                  <span className="monroney-price" data-muted={!amount ? "" : undefined}>
                    {amount ? `${entry.from ? "from " : ""}${money(amount)}` : "Quote"}
                  </span>
                  <Link
                    to={entry.path}
                    className="monroney-detail-link"
                    aria-label={`Details for ${entry.title}`}
                  >
                    <span>Details</span>
                    <ChevronRightIcon size={14} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="monroney-total" aria-label="Estimated build total">
          <div className="flex flex-col gap-2">
            <span className="monroney-total-label">Total as equipped</span>
            {total > 0 ? (
              <Price amount={total} from={hasFrom} reserveFrom className="text-4xl text-[#111827] sm:text-5xl" live />
            ) : (
              <span className="text-3xl font-black tracking-tight text-[#111827] sm:text-4xl">
                {chosen.length ? "Custom quote" : "Select options"}
              </span>
            )}
            <p className="m-0 text-sm text-[#4b5563]">
              {chosen.length === 0
                ? "Tick any service on the left to build a quick estimate."
                : `${chosen.length} ${chosen.length === 1 ? "service" : "services"} selected${quoteOnlyCount > 0 && total > 0 ? ` (+ ${quoteOnlyCount} quoted by vehicle)` : ""}.`}
            </p>
          </div>

          <div className="flex flex-col gap-3 pt-4">
            <Button
              label={chosen.length ? "Quote this build" : "Get a quote"}
              emphasis="solid"
              size="lg"
              className="w-full justify-center rounded-md"
              onPress={handleQuote}
            />
            <span className="text-xs text-[#6b7280]">
              Final pricing confirmed for your year, make, and model in Renton.
            </span>
          </div>
        </aside>
      </div>

      <div className="monroney-footer">
        <div className="flex items-center gap-3">
          <span className="monroney-barcode" aria-hidden="true" />
          <span className="monroney-fine">Published shop pricing · Renton, WA</span>
        </div>
        <Link to="/price-book" className="monroney-book-link">
          <span>Full price book</span>
          <ChevronRightIcon size={16} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
