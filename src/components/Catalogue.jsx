import * as React from "react";
import "./WorkGallery.css";
import "./PriceBook.css";
import { Badge, Button, cn } from "@jel/ui";
import { OverlayDialog } from "@jel/ui/overlays/overlays.jsx";
import { useQuote } from "../lib/quote.jsx";
import { useDialogHistory } from "../lib/router.jsx";
import { useNearViewport } from "../lib/use-near-viewport.js";
import { itemById } from "../lib/catalogue.js";
import { SectionHead, ServiceArt } from "./ui.jsx";
import {
  AccessoriesIcon, CarAudioIcon, ChevronRightIcon, CloseIcon, ConvertibleTopIcon, ExpandIcon, HeatedSeatIcon,
  LeatherStitchIcon, PhoneIcon, RemoteStartIcon, ShieldPpfIcon, SlidersIcon, SunUvIcon,
  WarrantyRibbonIcon, WindowTintIcon,
} from "../icons/automotive-icons.jsx";
import { TEL } from "../lib/contact.js";
import workCustomLeather from "../assets/studio/work/alea-leather-custom-diamond-stitch-seats.webp";
import workOldSchoolBench from "../assets/studio/work/custom-upholstery-old-school-bench-seat.webp";
import workSedanTint from "../assets/studio/work/window-tint-full-sedan.webp";
import workSuvTint from "../assets/studio/work/window-tint-full-suv.webp";
import workFrontSideTint from "../assets/studio/work/window-tint-front-side-windows.webp";
import workXpelFront from "../assets/studio/work/xpel-paint-protection-front-end.webp";
import workSmokedTails from "../assets/studio/work/xpel-smoked-tail-lights.webp";
import workPaintedWheels from "../assets/studio/work/painted-black-wheels.webp";
import studioFactoryLeather from "../assets/studio/leather-factory-after.webp";
import studioOemLeather from "../assets/studio/leather-oem-after.webp";
import studioSedanTint from "../assets/studio/tint-after.webp";
import studioSuvBase from "../assets/studio/tint-suv-before.webp";
import studioSuvMask from "../assets/studio/tint-suv-window-mask.png";
import studioSmokedTails from "../assets/studio/taillight-after.webp";
import studioBlackWheels from "../assets/studio/wheel-after.webp";
import seatArt from "./service-art/seat.svg";
import glassArt from "./service-art/glass.svg";
import filmArt from "./service-art/film.svg";
import radioArt from "./service-art/radio.svg";
import roofArt from "./service-art/roof.svg";
import lightArt from "./service-art/light.svg";

// Category icons for tabs and compact price-list rows.
export const CATEGORY_ICONS = {
  "seats-upholstery": LeatherStitchIcon,
  "window-tint": WindowTintIcon,
  "paint-protection-styling": ShieldPpfIcon,
  electronics: CarAudioIcon,
  "convertible-tops": ConvertibleTopIcon,
  accessories: AccessoriesIcon,
};

const CATEGORY_ART = {
  "seats-upholstery": seatArt,
  "window-tint": glassArt,
  "paint-protection-styling": filmArt,
  electronics: radioArt,
  "convertible-tops": roofArt,
  accessories: lightArt,
};

// Cards use restored shop photos or labelled studio previews. In details, use
// the uncropped shop photo if one was selected for this particular service.
const preview = (src, alt) => ({ kind: "preview", src, alt, width: 1344, height: 756 });
const ITEM_MEDIA = {
  "item-01": { shop: workCustomLeather, focus: "center 36%" },
  "item-02": { shop: itemById("item-02").image?.src, preview: preview(studioFactoryLeather, "Factory-match leather front seats") },
  "item-03": { preview: preview(studioOemLeather, "OEM replacement covers on both front seats"), detail: true },
  "item-04": { art: seatArt },
  "item-05": { icon: HeatedSeatIcon },
  "item-06": { icon: HeatedSeatIcon },
  "item-07": { shop: workOldSchoolBench, focus: "center 58%" },
  "item-08": { icon: LeatherStitchIcon },
  "item-09": { art: roofArt },
  "item-10": { shop: workSedanTint, preview: preview(studioSedanTint, "Silver sedan with tinted windows") },
  "item-11": { shop: workSuvTint, preview: { ...preview(studioSuvBase, "Silver SUV with tinted windows"), tintMask: studioSuvMask } },
  "item-12": { shop: workFrontSideTint, focus: "center 40%" },
  "item-13": { art: glassArt },
  "item-14": { icon: WindowTintIcon },
  "item-15": { icon: SunUvIcon },
  "item-16": { shop: workXpelFront, focus: "center 60%" },
  "item-17": { shop: workSmokedTails, preview: preview(studioSmokedTails, "Gloss smoked tail light film on a white coupe") },
  "item-18": { shop: workPaintedWheels, preview: preview(studioBlackWheels, "Gloss black multi-spoke wheel") },
  "item-19": { art: radioArt },
  "item-20": { icon: CarAudioIcon },
  "item-21": { icon: RemoteStartIcon },
  "item-22": { art: lightArt },
};

function resolveItemMedia(item) {
  const { shop, preview, focus, detail, art, icon } = ITEM_MEDIA[item.id] ?? {};
  const shopPhoto = shop && item.image ? { ...item.image, src: shop, kind: "shop", focus } : null;
  const card = preview ?? shopPhoto;
  const emblem = icon ? { kind: "icon", icon } : { kind: "art", src: art ?? CATEGORY_ART[item.category] };
  return { card, shopPhoto, emblem, detail };
}

function EmblemBox({ emblem, category }) {
  if (emblem?.kind === "art") {
    return (
      <div className="pb-row-emblem" data-kind="art" aria-hidden="true">
        <ServiceArt src={emblem.src} loading="lazy" decoding="async" />
      </div>
    );
  }
  const Icon = emblem?.icon || CATEGORY_ICONS[category] || SlidersIcon;
  return (
    <div className="pb-row-emblem" data-kind="icon" aria-hidden="true">
      <Icon size={24} />
    </div>
  );
}

function ItemPrices({ item }) {
  if (item.options.length) {
    return (
      <dl className="pb-tier-prices">
        {item.options.map(option => (
          <div key={option.name}><dt>{option.name}</dt><dd>{option.price}</dd></div>
        ))}
      </dl>
    );
  }
  return (
    <div className="pb-price-stack">
      <span className="pb-price">{item.price.label}</span>
      {item.unit && <span className="pb-unit">{item.unit}</span>}
    </div>
  );
}

function CardImage({ card, detail }) {
  const frame = React.useRef(null);
  const load = useNearViewport(frame);
  const small = card.kind === "shop" && galleryImages[`../assets/studio/work/cards/${card.file.split("/").pop()}`];
  return (
    <div className="pb-card-media" ref={frame} data-detail={detail || undefined}>
      {load && <>
        <img src={small || card.src} alt={card.alt} width={card.width} height={card.height}
          loading="lazy" decoding="async" style={{ objectPosition: card.focus }} />
        {card.tintMask && <div className="pb-tint-overlay" aria-hidden="true" style={{ "--pb-tint-mask": `url("${card.tintMask}")` }} />}
      </>}
      <span className="pb-media-tag">{card.kind === "shop" ? "Shop photo" : "Finish preview"}</span>
      <span className="pb-card-expand" aria-hidden="true"><ExpandIcon size={15} /></span>
    </div>
  );
}

// The whole card or row opens details via the stretched title button. Quote sits above that layer.
export function ItemCard({ item, onOpen, compact = false, showCategory = true }) {
  const { openQuote } = useQuote();
  const media = resolveItemMedia(item);
  // When one listing contains multiple packages, choose coverage before adding a price.
  const requestQuote = () => item.options.length ? onOpen(item) : openQuote({ picks: [item] });
  const action = item.options.length ? "Choose coverage" : "Quote";
  const quoteButton = (
    <Button label={action} aria-label={`${action} for ${item.title}`} aria-haspopup="dialog"
      emphasis="soft" tone="primary" size="md" className="pb-quote-btn" onPress={requestQuote} />
  );
  const badges = (showCategory || item.warranty) && (
    <div className="pb-badges">
      {showCategory && <Badge size="sm">{item.categoryLabel}</Badge>}
      {item.warranty && <Badge size="sm" tone="success" icon={WarrantyRibbonIcon}>{item.warranty}</Badge>}
    </div>
  );

  if (!media.card || compact) {
    const { emblem } = media;
    return (
      <article className="pb-row">
        <EmblemBox emblem={emblem} category={item.category} />
        <div className="pb-row-main">
          {badges}
          <h3 className="pb-item-title">
            <button
              type="button"
              onClick={() => onOpen(item)}
              className="pb-item-trigger"
              aria-label={`${item.title}: view details`}
            >
              {item.title}
            </button>
          </h3>
          <p className="pb-item-summary">{item.summary}</p>
        </div>
        <div className="pb-row-foot">
          <ItemPrices item={item} />
          <div className="pb-card-actions">
            <span className="pb-details-cue" aria-hidden="true">
              Details <ChevronRightIcon size={15} />
            </span>
            {quoteButton}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="pb-card">
      <CardImage card={media.card} detail={media.detail} />
      <div className="pb-card-body">
        {badges}
        <h3 className="pb-item-title">
          <button
            type="button"
            onClick={() => onOpen(item)}
            className="pb-item-trigger"
            aria-label={`${item.title}: view details`}
          >
            {item.title}
          </button>
        </h3>
        <p className="pb-item-summary">{item.summary}</p>
        <div className="pb-item-foot">
          <ItemPrices item={item} />
          {quoteButton}
        </div>
      </div>
    </article>
  );
}

export function ItemLightbox({ item: currentItem, onClose }) {
  useDialogHistory(Boolean(currentItem), onClose);
  const { openQuote } = useQuote();
  function requestQuote(id) {
    onClose();
    openQuote({ picks: [{ id }] });
  }
  const [view, setView] = React.useState("primary");
  const lastItem = React.useRef(currentItem);
  if (currentItem) lastItem.current = currentItem;
  const item = currentItem ?? lastItem.current;

  React.useEffect(() => {
    setView("primary");
  }, [currentItem?.id]);

  const media = item ? resolveItemMedia(item) : null;
  const hasPreview = media?.card?.kind === "preview";
  const hasShopPhoto = Boolean(media?.shopPhoto?.src);
  const hasMediaStage = Boolean(hasPreview || hasShopPhoto);
  const canSwitch = Boolean(hasPreview && hasShopPhoto);
  const showingShop = hasShopPhoto && (!hasPreview || view === "shop");

  const activePhoto = showingShop ? media?.shopPhoto : media?.card;
  const caption = showingShop
    ? "Uncropped shop photo from our printed price book."
    : "Simulated preview of the finish.";

  return (
    <OverlayDialog
      open={Boolean(currentItem)}
      onOpenChange={open => { if (!open) onClose(); }}
      title={item?.title || "Service details"}
      toolbar
      contentProps={{
        style: {
          "--ov-width": hasMediaStage ? "62rem" : "38rem",
          "--ov-radius": "1.5rem",
          "--ov-pad": "clamp(1rem, 3vw, 1.5rem)",
        },
      }}
    >
      {item && (
        <div className="pb-dialog-layout" data-has-media={hasMediaStage ? "true" : "false"}>
          {hasMediaStage && activePhoto && (
            <div className="pb-dialog-media-col">
              <div className={cn("pb-dialog-stage", !activePhoto.tintMask && "pb-dialog-stage-photo")}>
                {activePhoto.tintMask ? (
                  <div className="pb-dialog-suv-frame">
                    <img
                      src={activePhoto.src}
                      alt={activePhoto.alt}
                      width={activePhoto.width}
                      height={activePhoto.height}
                    />
                    <div
                      className="pb-tint-overlay"
                      aria-hidden="true"
                      style={{ "--pb-tint-mask": `url("${activePhoto.tintMask}")` }}
                    />
                  </div>
                ) : (
                  <img
                    src={activePhoto.src}
                    alt={activePhoto.alt}
                    width={activePhoto.width}
                    height={activePhoto.height}
                  />
                )}
              </div>
              <div className="pb-media-switcher">
                <p className="pb-media-caption">{caption}</p>
                {canSwitch && (
                  <div className="pb-media-toggle" role="group" aria-label="Choose image view">
                    <button
                      type="button"
                      aria-pressed={!showingShop}
                      onClick={() => setView("primary")}
                    >
                      Finish preview
                    </button>
                    <button
                      type="button"
                      aria-pressed={showingShop}
                      onClick={() => setView("shop")}
                    >
                      Shop photo
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="pb-dialog-details">
            {!hasMediaStage && media?.emblem && (
              <div className="pb-dialog-head-art">
                <EmblemBox emblem={media.emblem} category={item.category} />
                <div>
                  <p className="eyebrow m-0">{item.categoryLabel}</p>
                  {item.variant && <p className="pb-dialog-variant">{item.variant}</p>}
                </div>
              </div>
            )}

            {hasMediaStage && (
              <div>
                <p className="eyebrow m-0">{item.categoryLabel}</p>
                {item.variant && <p className="pb-dialog-variant">{item.variant}</p>}
              </div>
            )}

            <div className="pb-dialog-price-row">
              <p className="pb-dialog-price">{item.price.label}</p>
              {item.unit && <Badge size="md">{item.unit}</Badge>}
            </div>

            <p className="m-0 text-ink-soft">{item.description}</p>

            {(item.warranty || item.brands.length > 0) && (
              <div className="pb-badges">
                {item.warranty && <Badge size="md" tone="success" icon={WarrantyRibbonIcon}>{item.warranty}</Badge>}
                {item.brands.map(brand => <Badge key={brand} size="md" tone="accent">{brand}</Badge>)}
              </div>
            )}

            {item.specs.length > 0 && (
              <dl className="pb-dialog-specs">
                {item.specs.map(spec => (
                  <div key={spec.label}>
                    <dt>{spec.label}</dt>
                    <dd>{spec.value}</dd>
                  </div>
                ))}
              </dl>
            )}

            {item.options.length > 0 && (
              <ul className="pb-dialog-options">
                {item.options.map((option, index) => (
                  <li key={option.name}>
                    <div>
                      <strong>{option.name}</strong>
                      <span className="block tabular-nums">{option.price}</span>
                      {option.covers && <span className="mt-1 block text-muted-foreground">{option.covers}</span>}
                    </div>
                    <Button label="Quote" aria-label={`Quote ${option.name}`} emphasis="soft" size="lg"
                      className="rounded-full" onPress={() => requestQuote(`${item.id}-${index}`)} />
                  </li>
                ))}
              </ul>
            )}

            <div className="pb-dialog-actions">
              {!item.options.length && <Button
                label="Quote this"
                emphasis="solid"
                size="lg"
                className="rounded-full"
                onPress={() => requestQuote(item.id)}
              />}
              <Button
                as="a"
                href={TEL}
                label="Call"
                emphasis="soft"
                tone="neutral"
                size="lg"
                icon={PhoneIcon}
                className="rounded-full"
              />
            </div>
          </div>
        </div>
      )}
    </OverlayDialog>
  );
}

export function ItemGrid({ items, compact = false, showCategory = true, className }) {
  const [open, setOpen] = React.useState(null);
  const visualItems = compact ? [] : items.filter(item => Boolean(resolveItemMedia(item).card));
  const listItems = compact ? items : items.filter(item => !resolveItemMedia(item).card);

  return (
    <>
      <div className={cn("pb-grid-stack", className)}>
        {visualItems.length > 0 && (
          <div className="pb-visual-grid" data-count={visualItems.length}>
            {visualItems.map(item => (
              <ItemCard key={item.id} item={item} onOpen={setOpen} showCategory={showCategory} />
            ))}
          </div>
        )}
        {listItems.length > 0 && (
          <div className="pb-list-grid" data-count={listItems.length}>
            {listItems.map(item => (
              <ItemCard key={item.id} item={item} onOpen={setOpen} compact={compact} showCategory={showCategory} />
            ))}
          </div>
        )}
      </div>
      <ItemLightbox item={open} onClose={() => setOpen(null)} />
    </>
  );
}

const galleryImages = import.meta.glob("../assets/studio/work/**/*.webp", { eager: true, query: "?url", import: "default" });
const photos = [
  { id: "item-01", title: "Diamond stitch", caption: "White diamond stitching on black Alea leather in a truck cab.", focus: "center 39%" },
  { id: "item-16", title: "Paint protection", caption: "Clear XPEL film going on the front end of an orange muscle car.", focus: "center 85%" },
  { id: "item-12", title: "Front side tint", caption: "Tint on the driver and passenger windows of a dark SUV.", focus: "center 15%" },
  { id: "item-17", title: "Smoked tail lights", caption: "Gloss smoke film on the tail lights of a blue car.", focus: "center top" },
  { id: "item-08", title: "Contrast piping", caption: "Red piping follows the edges of the quilted navy seats.", focus: "center 80%" },
  { id: "item-07", title: "Custom bench", caption: "Diamond-quilted inserts and red piping on a navy bench seat." },
  { id: "item-18", title: "Wheel paint", caption: "Gloss black paint covers the spokes and the outer rims.", focus: "right center" },
  { id: "item-10", title: "Full window tint", caption: "Tinted side and rear windows on a black four-door coupe.", focus: "64% center" },
  { id: "item-11", title: "SUV tint", caption: "Dark side windows contrast with the white bodywork.", focus: "32% center" },
].map(photo => ({ ...photo, image: itemById(photo.id)?.image })).filter(photo => photo.image?.src);

export { photos as workPhotos };

export function WorkImage({ photo, thumbnail = false, card = false }) {
  const { image, focus } = photo;
  const useSquare = thumbnail && image.width <= 2 * image.height;
  const filename = image.file.split("/").pop();
  const folder = useSquare ? "thumbs/" : card ? "cards/" : "";
  const preview = galleryImages[`../assets/studio/work/${folder}${filename}`];
  return (
    <img
      src={preview ?? image.src} alt={thumbnail ? "" : image.alt}
      width={useSquare ? 128 : image.width * 2} height={useSquare ? 128 : image.height * 2}
      loading="lazy" decoding="async" draggable={false} style={{ "--gallery-focus": focus ?? image.focus }}
    />
  );
}

function GalleryCaption({ index, id, showTitle = false }) {
  return (
    <div className="gallery-caption" aria-live="polite" aria-atomic="true" id={id}>
      {photos.map((photo, number) => (
        <p key={photo.id} aria-hidden={number !== index}>
          <span className="sr-only">Photo {number + 1} of {photos.length}: </span>
          <strong className={showTitle ? undefined : "sr-only"}>{photo.title}</strong> {photo.caption}
        </p>
      ))}
    </div>
  );
}

export function WorkBento({ ref }) {
  const [selected, setSelected] = React.useState(0);
  const [viewing, setViewing] = React.useState(false);
  const captionId = React.useId();
  const viewer = React.useRef(null);
  const opener = React.useRef(null);
  useDialogHistory(viewing, () => viewer.current.close());
  const strip = React.useRef(null);
  const swipe = React.useRef(null);
  const swiped = React.useRef(false);
  const count = photos.length;
  const index = selected < count ? selected : 0;
  const active = photos[index];

  // The homepage highlights open the same full-size viewer and photo sequence.
  const openPhoto = React.useCallback((number, source) => {
    opener.current = source;
    setSelected(number);
    viewer.current.showModal();
    setViewing(true);
  }, []);
  React.useImperativeHandle(ref, () => ({ openPhoto }), [openPhoto]);
  function onViewerClose() {
    setViewing(false);
    // Chromium can focus the URL fragment after Back, overriding native dialog restoration.
    const source = opener.current;
    requestAnimationFrame(() => {
      if (source?.isConnected && !viewer.current?.open && (document.activeElement === document.body || document.activeElement?.matches(":target"))) {
        source.focus({ preventScroll: true });
      }
    });
  }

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
          aria-label={`View full photo: ${active.title}`}
          aria-describedby={captionId}
          onClick={event => openPhoto(index, event.currentTarget)}
        >
          <span className="gallery-exposure">
            <WorkImage photo={active} />
          </span>
          <span className="gallery-marker">
            {active.title}
            <span className="gallery-expand" aria-hidden="true"><ExpandIcon size={18} /></span>
          </span>
        </button>
      </div>
      <div className="gallery-notes">
        <GalleryCaption index={index} id={captionId} />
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
      <dialog className="gallery-viewer" aria-label="Selected work photos" ref={viewer} onClose={onViewerClose}>
        <form method="dialog"><button type="submit" aria-label="Close photo viewer"><CloseIcon /></button></form>
        <div className="gallery-full" {...gestures}>
          <WorkImage photo={active} />
        </div>
        <div className="gallery-footer">
          <GalleryCaption index={index} showTitle />
          {controls}
        </div>
      </dialog>
    </div>
  );
}
