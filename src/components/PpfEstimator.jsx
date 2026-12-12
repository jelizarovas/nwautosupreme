import * as React from "react";
import { Button } from "@jel/ui";
import { catalogue, itemById } from "../lib/catalogue.js";
import { PPF_COVERAGE, STYLING_ADDONS, ppfQuote } from "../lib/pricing.js";
import { money } from "../lib/catalogue-format.js";
import { useQuote } from "../lib/quote.jsx";
import { Price } from "./ui.jsx";
import { CheckIcon, GaugeSparkIcon, WheelRimIcon } from "../icons/automotive-icons.jsx";
import fastback from "./ppf-fastback.svg";
import "./PpfEstimator.css";

const ADDON_ICONS = { tails: GaugeSparkIcon, wheels: WheelRimIcon };
const PACKAGES = PPF_COVERAGE.map(entry => ppfQuote(catalogue, { coverage: entry.id }));
const HOOD_AND_FENDERS = "M75 242Q113 184 259 143L269 145Q455 129 614 169L628 169C607 224 632 341 649 389L623 395C622 315 589 253 528 259Q478 263 454 313L427 286Q443 264 442 245L336 296 301 302Q119 279 75 242Z";
const FILM_EDGE = "M130 174Q248 212 484 227L493 278";
const DOOR_CUP = "M-18-4A19 11 0 0 1 18-4Z M-18 4A19 11 0 0 0 18 4Z";

function CoverageMap({ coverage }) {
  const id = React.useId();
  const partial = coverage.id === "partial";
  const film = "url(#" + id + "-film)";

  return (
    <figure className="ppf-map">
      <svg viewBox="0 0 1120 530" role="img" aria-label={coverage.label + ": " + coverage.covers + ". Inset shows the hood up close."}>
        <defs>
          <linearGradient id={id + "-film"} x1="0" y1="0" x2="0.24" y2="1">
            <stop stopColor="#008ef8" stopOpacity=".55" />
            <stop offset="1" stopColor="#0043ef" stopOpacity=".72" />
          </linearGradient>
          <clipPath id={id + "-panels"}>
            <path d={HOOD_AND_FENDERS} />
          </clipPath>
          <clipPath id={id + "-lens"}>
            <circle cx="105" cy="89" r="72" />
          </clipPath>
        </defs>
        <g id={id + "-car"}>
          <image href={fastback} width="1120" height="530" />
          <g clipPath={"url(#" + id + "-panels)"}>
            <path d={partial ? FILM_EDGE + "V530H0V174Z" : HOOD_AND_FENDERS} fill={film} />
            {partial && (
              <g fill="none">
                <path d={FILM_EDGE} stroke="#0750a3" strokeWidth="4" />
                <path d={FILM_EDGE} stroke="#bffaff" strokeWidth="2" />
              </g>
            )}
          </g>
          {partial && (
            <g>
              <path d="M201 131Q198 119 207 118 228 116 241 125L244 131Z M644 163Q645 140 674 142 704 144 710 158L706 164 654 169Z" fill={film} stroke="#005ed7" strokeWidth="2" />
              <path d="M797 159Q776 240 803 353 M933 143 854 325Q847 344 827 348" fill="none" stroke="#0580ff" strokeOpacity=".86" strokeWidth="7" />
              <g fill="#0066f7" fillOpacity=".88">
                <path d={DOOR_CUP} transform="translate(753 211) rotate(-7)" />
                <path d={DOOR_CUP} transform="translate(881 195) rotate(-7) scale(.8)" />
              </g>
            </g>
          )}
        </g>
        <path d="M152 142 211 195" stroke="currentColor" strokeWidth="2" />
        <circle cx="211" cy="195" r="7" fill="#172747" stroke="white" strokeWidth="3" />
        <g clipPath={"url(#" + id + "-lens)"}>
          <use href={"#" + id + "-car"} transform="translate(105 89) scale(2.5) translate(-211 -195)" />
        </g>
        <circle cx="105" cy="89" r="72" fill="none" stroke="currentColor" strokeWidth="3" />
      </svg>
      <figcaption>Clear film shown in blue for comparison</figcaption>
    </figure>
  );
}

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
            <div className="flex flex-[1_1_11rem] flex-col gap-1">
              <Price amount={quote.total} from={quote.from} className="text-4xl sm:text-5xl" live />
              <span className="text-sm text-muted-foreground">{quote.lines.map(line => line.label).join(" + ")}</span>
            </div>
            <Button
              label="Quote"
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
