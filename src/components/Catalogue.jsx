import * as React from "react";
import { Badge, Button, cn } from "@jel/ui";
import { OverlayDialog } from "@jel/ui/overlays/overlays.jsx";
import { Link } from "../lib/router.jsx";
import { useQuote } from "../lib/quote.jsx";
import {
  AccessoriesIcon, CarAudioIcon, ChevronRightIcon, ConvertibleTopIcon, ExpandIcon, LeatherStitchIcon, PhoneIcon, ShieldPpfIcon, SlidersIcon,
  WarrantyRibbonIcon, WindowTintIcon,
} from "../icons/automotive-icons.jsx";
import { TEL } from "../lib/contact.js";

function Photo({ image, className }) {
  return (
    <div className={cn("photo-frame", className)} data-fit={image.fit} style={{ "--photo": `url("${image.src}")` }}>
      <img src={image.src} alt={image.alt} width={image.width} height={image.height} loading="lazy" decoding="async" style={{ objectPosition: image.focus }} />
    </div>
  );
}

// Category icons for cards and tabs without a photo.
export const CATEGORY_ICONS = {
  "seats-upholstery": LeatherStitchIcon,
  "window-tint": WindowTintIcon,
  "paint-protection-styling": ShieldPpfIcon,
  electronics: CarAudioIcon,
  "convertible-tops": ConvertibleTopIcon,
  accessories: AccessoriesIcon,
};

// The whole card opens the details: the title's button stretches over it. Quote sits above that layer.
export function ItemCard({ item, onOpen, compact = false, showCategory = true }) {
  const { openQuote } = useQuote();
  const Icon = CATEGORY_ICONS[item.category] || SlidersIcon;
  return (
    <article className="tile lift group relative flex cursor-pointer flex-col overflow-hidden">
      {item.image ? (
        <div className="relative">
          <Photo image={item.image} className={compact ? "aspect-[16/10]" : "aspect-[3/2]"} />
          <span aria-hidden="true" className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-black/45 text-white opacity-0 backdrop-blur transition-opacity group-hover:opacity-100">
            <ExpandIcon size={16} />
          </span>
        </div>
      ) : (
        <div aria-hidden="true" className={cn("grid place-items-center bg-surface-2 text-accent-ink", compact ? "aspect-[16/10]" : "aspect-[3/2]")}>
          <Icon size={48} />
        </div>
      )}
      <div className="flex flex-1 flex-col gap-3 p-5">
        {(showCategory || item.warranty) && (
          <div className="flex flex-wrap items-center gap-1.5">
            {showCategory && <Badge size="sm">{item.categoryLabel}</Badge>}
            {item.warranty && <Badge size="sm" tone="success" icon={WarrantyRibbonIcon}>{item.warranty}</Badge>}
          </div>
        )}
        <h3 className="m-0 text-lg font-bold leading-snug">
          <button
            type="button"
            onClick={() => onOpen(item)}
            className="cursor-pointer border-0 bg-transparent p-0 text-left font-[inherit] text-inherit after:absolute after:inset-0 after:rounded-card after:content-[''] focus-visible:outline-none focus-visible:after:shadow-[inset_0_0_0_3px_hsl(var(--ring))]"
            aria-label={`${item.title}: view details`}
          >
            {item.title}
          </button>
        </h3>
        <p className="m-0 text-sm text-muted-foreground">{item.summary}</p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-2">
          <div className="flex flex-col">
            <span className="text-xl font-extrabold tabular-nums">{item.price.label}</span>
            {item.unit && <span className="text-xs text-muted-foreground">{item.unit}</span>}
          </div>
          <Button label="Quote" emphasis="quiet" size="sm" className="relative z-10 rounded-full" onPress={() => openQuote({ service: item.quoteLabel })} />
        </div>
      </div>
    </article>
  );
}

export function ItemLightbox({ item, onClose }) {
  const { openQuote } = useQuote();
  return (
    <OverlayDialog
      open={Boolean(item)}
      onOpenChange={open => { if (!open) onClose(); }}
      title={item?.title || "Photo"}
      toolbar
      contentProps={{ style: { "--ov-width": "64rem", "--ov-radius": "1.75rem", "--ov-pad": "1.25rem" } }}
    >
      {item && (
        <div className={cn("grid gap-6", item.image && "md:grid-cols-[minmax(0,1.4fr)_minmax(16rem,1fr)]")}>
          {item.image ? (
            <div className="grid place-items-center overflow-hidden rounded-card bg-surface-2">
              {/* Uncropped: the whole scan, as printed in the price book. */}
              <img src={item.image.src} alt={item.image.alt} width={item.image.width} height={item.image.height} className="max-h-[70dvh] w-auto object-contain" style={{ filter: "contrast(1.05) saturate(1.05)" }} />
            </div>
          ) : null}
          <div className="flex flex-col gap-4">
            <p className="eyebrow m-0">{item.categoryLabel}</p>
            <p className="m-0 text-3xl font-extrabold tabular-nums">{item.price.label}</p>
            <p className="m-0 text-ink-soft">{item.description}</p>
            <div className="flex flex-wrap gap-1.5">
              {item.unit && <Badge size="md">{item.unit}</Badge>}
              {item.warranty && <Badge size="md" tone="success" icon={WarrantyRibbonIcon}>{item.warranty}</Badge>}
              {item.brands.map(brand => <Badge key={brand} size="md" tone="accent">{brand}</Badge>)}
            </div>
            {item.specs.length > 0 && (
              <dl className="m-0 grid gap-2 text-sm">
                {item.specs.map(spec => (
                  <div key={spec.label} className="flex gap-3"><dt className="w-28 shrink-0 text-muted-foreground">{spec.label}</dt><dd className="m-0">{spec.value}</dd></div>
                ))}
              </dl>
            )}
            {item.options.length > 0 && (
              <ul className="m-0 flex list-none flex-col gap-2 p-0 text-sm">
                {item.options.map(option => (
                  <li key={option.name} className="rounded-chip bg-surface-2 p-3"><strong>{option.name}</strong> {option.price && <span className="tabular-nums">· {option.price}</span>}{option.covers && <span className="block text-muted-foreground">{option.covers}</span>}</li>
                ))}
              </ul>
            )}
            <div className="mt-auto flex flex-wrap gap-2 pt-2">
              <Button label="Quote this" emphasis="solid" size="lg" className="rounded-full" onPress={() => { onClose(); openQuote({ service: item.quoteLabel }); }} />
              <Button as="a" href={TEL} label="Call" emphasis="soft" tone="neutral" size="lg" icon={PhoneIcon} className="rounded-full" />
            </div>
          </div>
        </div>
      )}
    </OverlayDialog>
  );
}

export function ItemGrid({ items, compact = false, showCategory = true, className }) {
  const [open, setOpen] = React.useState(null);
  return (
    <>
      <div className={cn("grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4", className)}>
        {items.map(item => <ItemCard key={item.id} item={item} onOpen={setOpen} compact={compact} showCategory={showCategory} />)}
      </div>
      <ItemLightbox item={open} onClose={() => setOpen(null)} />
    </>
  );
}

const KEY_BOARD_META = [
  { ro: "RO# 0412", tilt: -2.1, label: "Diamond Stitch" },
  { ro: "RO# 0418", tilt: 1.6, label: "Full Sedan Tint" },
  { ro: "RO# 0421", tilt: -1.3, label: "XPEL Front End" },
  { ro: "RO# 0425", tilt: 2.2, label: "Smoked Tail Lights" },
  { ro: "RO# 0430", tilt: -1.6, label: "Gloss Black Wheels" },
];

// Shop finished-jobs key rack: hanging prints with manila repair-order key tags (no prices) + 6th key hook to the price book.
export function WorkBento({ tiles, className }) {
  const [open, setOpen] = React.useState(null);
  return (
    <>
      <div className={cn("keyboard-wrap", className)}>
        <div className="keyboard-rail" aria-hidden="true">
          <span className="keyboard-screw" />
          <span className="keyboard-screw" />
        </div>

        <div className="keyboard-hooks">
          {tiles.map(({ item }, index) => {
            const meta = KEY_BOARD_META[index] || { ro: `RO# 04${index + 35}`, tilt: index % 2 ? 1.5 : -1.5, label: item.title };
            return (
              <div key={item.id} className="keyboard-slot">
                <span className="keyboard-hook" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => setOpen(item)}
                  aria-label={`${item.title}: view completed job`}
                  className="keyboard-hanger group"
                  style={{ "--kb-tilt": `${meta.tilt}deg` }}
                >
                  <span className="keyboard-eyelet" aria-hidden="true" />
                  <span className="keyboard-print">
                    <img
                      src={item.image.src}
                      alt={item.image.alt}
                      width={item.image.width}
                      height={item.image.height}
                      loading="lazy"
                      decoding="async"
                      style={{ objectPosition: item.image.focus }}
                    />
                    <span className="keyboard-sheen" aria-hidden="true" />
                    <span className="keyboard-expand" aria-hidden="true">
                      <ExpandIcon size={14} />
                    </span>
                  </span>
                  <span className="keyboard-tag">
                    <span className="keyboard-ro">{meta.ro}</span>
                    <span className="keyboard-job">{meta.label}</span>
                    <span className="keyboard-cat">{item.categoryLabel}</span>
                  </span>
                </button>
              </div>
            );
          })}

          <div className="keyboard-slot">
            <span className="keyboard-hook" aria-hidden="true" />
            <Link to="/price-book" className="keyboard-hanger keyboard-pricebook-hanger" style={{ "--kb-tilt": "1.8deg" }}>
              <span className="keyboard-eyelet" aria-hidden="true" />
              <span className="keyboard-brass-key" aria-hidden="true">
                <svg viewBox="0 0 48 64" width="38" height="50" fill="none">
                  <circle cx="24" cy="17" r="11" stroke="currentColor" strokeWidth="3.5" />
                  <circle cx="24" cy="14" r="3" fill="currentColor" />
                  <path d="M24 28 V57 M24 44 H34 M24 51 H31" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
                </svg>
              </span>
              <span className="keyboard-tag keyboard-tag-book">
                <span className="keyboard-ro">22 SERVICES</span>
                <span className="keyboard-job flex items-center justify-center gap-1">
                  <span>Full price book</span>
                  <ChevronRightIcon size={14} aria-hidden="true" />
                </span>
              </span>
            </Link>
          </div>
        </div>
      </div>
      <ItemLightbox item={open} onClose={() => setOpen(null)} />
    </>
  );
}
