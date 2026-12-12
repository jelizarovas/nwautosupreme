import * as React from "react";
import "@fontsource/permanent-marker/latin-400.css";
import "./WorkGallery.css";
import { Badge, Button, cn } from "@jel/ui";
import { OverlayDialog } from "@jel/ui/overlays/overlays.jsx";
import { useQuote } from "../lib/quote.jsx";
import { itemById } from "../lib/catalogue.js";
import { SectionHead } from "./ui.jsx";
import {
  AccessoriesIcon, CarAudioIcon, ChevronRightIcon, CloseIcon, ConvertibleTopIcon, ExpandIcon, LeatherStitchIcon, PhoneIcon, ShieldPpfIcon, SlidersIcon,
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

const galleryImages = import.meta.glob("../assets/studio/work/**/*.webp", { eager: true, query: "?url", import: "default" });
const photos = [
  { id: "item-01", title: "Diamond stitch", caption: "White thread outlines the diamonds on black Alea leather.", focus: "center 47%" },
  { id: "item-16", title: "Paint protection", caption: "Hood up for a clear XPEL film install on the front end.", focus: "center 85%" },
  { id: "item-17", title: "Smoked tail lights", caption: "Gloss smoke film darkens the lenses against bright blue paint.", focus: "center top" },
  { id: "item-08", title: "Contrast piping", caption: "Red piping follows the edges of the quilted navy seats.", focus: "center 80%" },
  { id: "item-07", title: "Custom bench", caption: "Two quilted inserts frame the smooth center of the bench." },
  { id: "item-18", title: "Wheel paint", caption: "Gloss black paint covers the spokes and the outer rims.", focus: "right center" },
  { id: "item-12", title: "Front side tint", caption: "Bright trim traces the top edge of the tinted side glass.", focus: "center 15%" },
  { id: "item-10", title: "Sedan tint", caption: "The tinted windows follow the slope of the roofline.", focus: "75% center" },
  { id: "item-11", title: "SUV tint", caption: "Dark side windows contrast with the white bodywork.", focus: "left center" },
].map(photo => ({ ...photo, image: itemById(photo.id)?.image })).filter(photo => photo.image?.src);

function isPanorama(image) {
  return image.width > 2 * image.height;
}

function WorkImage({ photo, thumbnail = false }) {
  const { image, focus } = photo;
  const useSquare = thumbnail && !isPanorama(image);
  const filename = image.file.split("/").pop();
  const preview = galleryImages[`../assets/studio/work/${useSquare ? "thumbs/" : ""}${filename}`];
  return (
    <img
      src={preview ?? image.src} alt={thumbnail ? "" : image.alt}
      width={useSquare ? 128 : image.width * 2} height={useSquare ? 128 : image.height * 2}
      loading="lazy" decoding="async" draggable={false} style={{ "--gallery-focus": focus ?? image.focus }}
    />
  );
}

export function WorkBento() {
  const [selected, setSelected] = React.useState(0);
  const captionId = React.useId();
  const viewer = React.useRef(null);
  const strip = React.useRef(null);
  const swipe = React.useRef(null);
  const swiped = React.useRef(false);
  const count = photos.length;
  const index = selected < count ? selected : 0;
  const active = photos[index];

  React.useEffect(() => {
    const row = strip.current;
    const thumb = row?.children[index];
    if (!thumb || row.scrollWidth <= row.clientWidth) return;
    row.scrollLeft = thumb.offsetLeft - (row.clientWidth - thumb.offsetWidth) / 2;
  }, [index, count]);

  if (!active) return null;

  const position = `${index + 1} of ${count}`;
  const previous = (index + count - 1) % count;
  const next = (index + 1) % count;

  function navigate(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const inStrip = strip.current?.contains(event.target);
    const keys = { ArrowLeft: previous, ArrowRight: next, Home: 0, End: count - 1 };
    if (inStrip && getComputedStyle(strip.current).display === "grid") {
      keys.ArrowUp = (index + count - 3) % count;
      keys.ArrowDown = (index + 3) % count;
    }
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    const target = keys[event.key];
    setSelected(target);
    if (inStrip) strip.current.children[target].focus({ preventScroll: true });
  }

  const gestures = {
    onPointerDown(event) {
      swiped.current = false;
      swipe.current = event.isPrimary && event.button === 0 ? event.nativeEvent : null;
    },
    onPointerCancel() { swipe.current = null; },
    onPointerUp(event) {
      const origin = swipe.current;
      swipe.current = null;
      if (origin?.pointerId !== event.pointerId) return;
      const distance = event.clientX - origin.clientX;
      if (Math.abs(distance) > Math.max(44, Math.abs(event.clientY - origin.clientY) * 1.4)) {
        swiped.current = true;
        setSelected(distance < 0 ? next : previous);
      }
    },
    onClickCapture(event) {
      if (swiped.current && event.detail > 0) event.stopPropagation();
      swiped.current = false;
    },
  };

  const controls = count > 1 && (
    <div className="gallery-controls">
      <button type="button" aria-label="Previous photo" onClick={() => setSelected(previous)}><ChevronRightIcon size={20} className="rotate-180" /></button>
      <span aria-hidden="true">{String(index + 1).padStart(2, "0")} <span>/</span> {String(count).padStart(2, "0")}</span>
      <button type="button" aria-label="Next photo" onClick={() => setSelected(next)}><ChevronRightIcon size={20} /></button>
    </div>
  );

  return (
    <div className="gallery-stage" role="group" aria-roledescription="carousel" aria-labelledby="featured-title" onKeyDown={navigate}>
      <SectionHead id="featured-title" title="Selected work" className="gallery-heading" />
      <div className="gallery-slide" role="group" aria-roledescription="slide" aria-label={position} {...gestures}>
        <button
          type="button" className="gallery-print" aria-haspopup="dialog"
          data-wide={isPanorama(active.image) || undefined}
          aria-label={`View full photo: ${active.title}`}
          aria-describedby={captionId}
          onClick={() => viewer.current.showModal()}
        >
          <span className="gallery-exposure" style={{ aspectRatio: isPanorama(active.image) ? active.image.width / active.image.height : undefined }}>
            <WorkImage photo={active} />
          </span>
          <span className="gallery-marker">
            {active.title}
            <span className="gallery-expand" aria-hidden="true"><ExpandIcon size={18} /></span>
          </span>
        </button>
      </div>
      <div className="gallery-notes">
        <p className="gallery-caption" aria-live="polite" aria-atomic="true">
          <span className="sr-only">Photo {position}: {active.title}. </span>
          <span id={captionId}>{active.caption}</span>
        </p>
        {controls}
        {count > 1 && (
          <div className="gallery-strip" ref={strip} role="toolbar" aria-label="Choose a photo">
            {photos.map((photo, number) => (
              <button
                key={photo.id} type="button" aria-label={`Show photo ${number + 1}: ${photo.title}`}
                aria-current={index === number ? "true" : undefined} tabIndex={index === number ? 0 : -1}
                onClick={() => setSelected(number)}
              >
                <WorkImage photo={photo} thumbnail />
              </button>
            ))}
          </div>
        )}
      </div>
      <dialog className="gallery-viewer" aria-label="Selected work photos" ref={viewer}>
        <form method="dialog"><button type="submit" aria-label="Close photo viewer"><CloseIcon /></button></form>
        <div className="gallery-full" {...gestures}>
          <WorkImage photo={active} />
        </div>
        <div className="gallery-footer">
          <div aria-live="polite" aria-atomic="true"><span className="sr-only">Photo {position}: </span><strong>{active.title}</strong> {active.caption}</div>
          {controls}
        </div>
      </dialog>
    </div>
  );
}
