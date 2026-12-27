// Small shared pieces: section headings, the directional rolling price readout, the logo.
import * as React from "react";
import { RollingCount, cn } from "@jel/ui";
import { money } from "../lib/catalogue-format.js";
import { useTheme } from "../lib/theme.jsx";
import logoLight from "../assets/logo/logo-page-2.svg";
import logoDark from "../assets/logo/logo-reverse-white.svg";
import headerLogoLight from "../assets/logo/logo-header-color.svg";
import headerLogoDark from "../assets/logo/logo-header-white.svg";

void RollingCount;

export function Logo({ className, eager = false, compact = false, reversed = false }) {
  const light = compact ? headerLogoLight : logoLight;
  const dark = compact ? headerLogoDark : logoDark;
  const common = { alt: "", width: 346, height: compact ? 147 : 176, decoding: "async" };
  return (
    <span className={cn("block", className)}>
      <img {...common} src={light} loading={eager && !reversed ? "eager" : "lazy"} className="logo-light h-full w-auto" />
      <img {...common} src={dark} loading={eager && reversed ? "eager" : "lazy"} className="logo-dark h-full w-auto" />
    </span>
  );
}

// The SVG's :target selects the palette. WebKit needs a fresh image for fragment changes.
export function ServiceArt({ src, alt = "", ...props }) {
  const { mode } = useTheme();
  return <img key={mode} src={mode === "dark" ? `${src}#night` : src} alt={alt} width={160} height={124} {...props} />;
}

// Type scale: display for page h1s, a calmer headline for section h2s.
export const DISPLAY = "m-0 text-[clamp(2.25rem,4.5vw,3.5rem)] font-extrabold leading-[1.04]";
export const HEADLINE = "m-0 text-[clamp(1.75rem,2.8vw,2.35rem)] font-bold leading-[1.12]";

export function SectionHead({ eyebrow, title, lede, id, align = "start", className, children, as: Tag = "h2" }) {
  const display = Tag === "h1";
  return (
    <div className={cn("flex flex-col", display ? "gap-3" : "gap-2", align === "center" && "items-center text-center", className)}>
      {eyebrow && <p className="eyebrow m-0">{eyebrow}</p>}
      <Tag id={id} className={display ? DISPLAY : HEADLINE}>{title}</Tag>
      {lede && <p className={cn("m-0 max-w-[40rem] text-muted-foreground", display ? "text-lg" : "text-base")}>{lede}</p>}
      {children}
    </div>
  );
}

const PRICE_FMT = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const DIGIT_RE = /\d/;

// Directional mechanical odometer: rolls EVERY digit up on price increase or down on price decrease,
// keeping every digit inside a permanent tabular 1ch slot so width never shrinks when settling.
function OdometerDigits({ value }) {
  const [state, setState] = React.useState(() => ({ prev: value, curr: value, dir: 0, rollId: 0 }));
  if (state.curr !== value) {
    setState(s => ({
      prev: s.curr,
      curr: value,
      dir: value > s.curr ? 1 : -1,
      rollId: s.rollId + 1,
    }));
  }

  const currChars = [...PRICE_FMT.format(state.curr)];
  const prevDigits = [...PRICE_FMT.format(state.prev)].filter(c => DIGIT_RE.test(c)).reverse();
  const totalDigits = currChars.filter(c => DIGIT_RE.test(c)).length;
  let place = totalDigits;

  return (
    <span className="odo" aria-hidden="true">
      {currChars.map((ch, i) => {
        if (!DIGIT_RE.test(ch)) {
          return <span key={`s-${i}`} className="odo-sep">{ch}</span>;
        }
        place -= 1;
        const fromDigit = prevDigits[place] ?? "0";
        const toNum = Number(ch);
        // Intermediate digit makes even unchanged digits (e.g. 9 -> 9 in 899 -> 399) visibly roll through.
        const midDigit = String((toNum + (state.dir > 0 ? 9 : 1)) % 10);
        const strip = state.dir === 0
          ? [ch]
          : state.dir > 0
            ? [fromDigit, midDigit, ch]
            : [ch, midDigit, fromDigit];

        return (
          <span key={`d-${place}`} className="odo-slot">
            <span
              key={state.rollId}
              className="odo-reel"
              data-dir={state.dir > 0 ? "up" : state.dir < 0 ? "down" : undefined}
              style={{ "--odo-delay": `${(totalDigits - 1 - place) * 42}ms` }}
            >
              {strip.map((d, idx) => (
                <span key={idx} className="odo-digit">{d}</span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}

// A price that rolls every digit directionally when it changes. Screen readers get the plain amount.
export function Price({ amount, from = false, reserveFrom = false, className, live = false }) {
  const showFromSlot = from || reserveFrom;
  return (
    <span className={cn("price-big inline-flex items-center gap-2", className)}>
      {showFromSlot && (
        <span
          aria-hidden="true"
          data-visible={from ? "true" : "false"}
          className="price-from text-[0.38em] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
        >
          From
        </span>
      )}
      <span aria-hidden="true" className="inline-flex items-center">
        <span className="mr-0.5 text-[0.6em] opacity-70">$</span>
        <OdometerDigits value={amount} />
      </span>
      <span className="sr-only" aria-live={live ? "polite" : undefined}>{from ? "From " : ""}{money(amount)}</span>
    </span>
  );
}

export function IconBubble({ icon: Icon, className, size = 22 }) {
  return (
    <span aria-hidden="true" className={cn("grid size-12 shrink-0 place-items-center rounded-chip bg-primary/10 text-accent-ink", className)}>
      <Icon size={size} />
    </span>
  );
}
