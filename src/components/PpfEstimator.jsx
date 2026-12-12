import * as React from "react";
import { Button } from "@jel/ui";
import { catalogue, itemById } from "../lib/catalogue.js";
import { PPF_COVERAGE, STYLING_ADDONS, ppfQuote } from "../lib/pricing.js";
import { money } from "../lib/catalogue-format.js";
import { useQuote } from "../lib/quote.jsx";
import { Price } from "./ui.jsx";
import { CheckIcon, GaugeSparkIcon, WheelRimIcon } from "../icons/automotive-icons.jsx";
import { CoverageMap } from "./CoverageMap.jsx";
import "./PpfEstimator.css";

const ADDON_ICONS = { tails: GaugeSparkIcon, wheels: WheelRimIcon };
const PACKAGES = PPF_COVERAGE.map(entry => ppfQuote(catalogue, { coverage: entry.id }));

export function PpfEstimator({ home = false }) {
  const { openQuote } = useQuote();
  const group = React.useId();
  const [coverage, setCoverage] = React.useState("partial");
  const [addons, setAddons] = React.useState([]);
  const quote = ppfQuote(catalogue, { coverage, addons: home ? [] : addons });
  const toggle = id => setAddons(list => (list.includes(id) ? list.filter(entry => entry !== id) : [...list, id]));

  return (
    <div className="ppf-estimator">
      <div className="ppf-comparison">
        <CoverageMap coverage={quote.coverage} />
        <div className="flex min-w-0 flex-col gap-5">
          <fieldset className="grid min-w-0 gap-2">
            <legend className="sr-only">XPEL coverage</legend>
            {PACKAGES.map(({ coverage: entry, total, from }) => (
              <label className="ppf-option" key={entry.id}>
                <input type="radio" name={group} value={entry.id} checked={coverage === entry.id} onChange={() => setCoverage(entry.id)} />
                <span className="ppf-option-title">
                  <strong>{entry.label}</strong>
                  <span className="whitespace-nowrap text-sm font-semibold tabular-nums">{from ? "From " : ""}{money(total)}</span>
                </span>
                <span className="col-start-2 text-sm text-ink-soft">{entry.covers}</span>
              </label>
            ))}
          </fieldset>
          {!home && (
            <fieldset className="grid min-w-0 gap-2">
              <legend className="mb-2 text-sm font-semibold">Styling add-ons</legend>
              {STYLING_ADDONS.map(addon => {
                const on = addons.includes(addon.id);
                const item = itemById(addon.item);
                return (
                  <Button
                    key={addon.id}
                    row
                    size="lg"
                    icon={on ? CheckIcon : ADDON_ICONS[addon.id]}
                    label={addon.label}
                    showLabel
                    emphasis={on ? "soft" : "quiet"}
                    selected={on}
                    aria-pressed={on}
                    onPress={() => toggle(addon.id)}
                    className="rounded-chip bg-card"
                  >
                    <span className="font-bold tabular-nums">{addon.from ? "from " : ""}{money(item.price.amount)}</span>
                  </Button>
                );
              })}
            </fieldset>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <div className="flex flex-[1_1_9rem] flex-col gap-1">
              <Price amount={quote.total} from={quote.from} className="text-4xl sm:text-5xl" live />
              <span className="text-sm text-muted-foreground">{quote.lines.map(line => line.label).join(" + ")}</span>
            </div>
            <Button
              label="Get a quote"
              emphasis="solid"
              size="lg"
              className="rounded-full"
              onPress={() => openQuote({ service: quote.service, notes: "", lines: quote.lines, total: quote.total, from: quote.from })}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
