import * as React from "react";
import { Button, ButtonGroup } from "@jel/ui";
import { catalogue, itemById } from "../lib/catalogue.js";
import { PPF_COVERAGE, STYLING_ADDONS, ppfQuote } from "../lib/pricing.js";
import { money } from "../lib/catalogue-format.js";
import { useQuote } from "../lib/quote.jsx";
import { Price } from "./ui.jsx";
import { CheckIcon, GaugeSparkIcon, WheelRimIcon } from "../icons/automotive-icons.jsx";

const ADDON_ICONS = { tails: GaugeSparkIcon, wheels: WheelRimIcon };

export function PpfEstimator() {
  const { openQuote } = useQuote();
  const [coverage, setCoverage] = React.useState("partial");
  const [addons, setAddons] = React.useState([]);
  const quote = ppfQuote(catalogue, { coverage, addons });
  const toggle = id => setAddons(list => (list.includes(id) ? list.filter(entry => entry !== id) : [...list, id]));

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-12">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-3">
          <p className="m-0 text-sm font-semibold">Coverage</p>
          <ButtonGroup
            label="Coverage"
            options={PPF_COVERAGE.map(entry => ({ value: entry.id, label: `${entry.label} ${money(ppfQuote(catalogue, { coverage: entry.id }).total)}` }))}
            value={coverage}
            onChange={setCoverage}
            collapse="fit"
            shape="round"
            className="w-fit max-w-full"
          />
          <p className="m-0 text-muted-foreground">{quote.coverage.covers}.</p>
        </div>
        <div className="flex flex-col gap-2" role="group" aria-labelledby="styling-label">
          <p id="styling-label" className="m-0 text-sm font-semibold">Styling add-ons</p>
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
        </div>
      </div>

      <div className="tile flex flex-col justify-between gap-6 p-6 lg:p-8">
        <div className="flex flex-col gap-3">
          <span className="eyebrow">Your estimate</span>
          <Price amount={quote.total} from className="text-6xl" live />
          <ul className="m-0 flex list-none flex-col gap-2 p-0 text-ink-soft">
            {quote.lines.map(line => (
              <li key={line.id} className="flex justify-between gap-4">
                <span>{line.label}</span>
                <span className="tabular-nums">{money(line.price)}</span>
              </li>
            ))}
          </ul>
        </div>
        <Button label="Quote this package" emphasis="solid" size="lg" className="w-fit rounded-full" onPress={() => openQuote({ service: quote.service, notes: quote.notes })} />
      </div>
    </div>
  );
}
