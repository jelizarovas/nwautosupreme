import * as React from "react";
import { ButtonGroup, cn } from "@jel/ui";
import { ExpandIcon } from "../icons/automotive-icons.jsx";
import { PAIRS } from "../lib/before-after-pairs.js";

export function BeforeAfterSlider({ pair, afterSlides, afterId, initialCut = 50, compactCaption = false, hideCaption = false, chin, className }) {
  const [cut, setCut] = React.useState(initialCut);
  const [dragging, setDragging] = React.useState(false);
  const boxRef = React.useRef(null);

  React.useEffect(() => {
    setCut(initialCut);
  }, [pair.id, initialCut]);

  const activeSlideIndex = afterSlides?.length
    ? Math.max(0, afterSlides.findIndex(slide => slide.id === afterId))
    : 0;
  const activeSlide = afterSlides?.[activeSlideIndex];
  const captionText = activeSlide?.shortCaption || pair.shortCaption || pair.caption;

  const fromPointer = event => {
    const box = boxRef.current?.getBoundingClientRect();
    if (!box) return;
    setCut(Math.min(100, Math.max(0, ((event.clientX - box.left) / box.width) * 100)));
  };

  return (
    <figure className={cn("m-0", className)}>
      <div className="ba-frame">
        <div
          ref={boxRef}
          className="ba"
          style={{ "--cut": `${cut}%` }}
          data-dragging={dragging ? "" : undefined}
          onPointerDown={event => { if (event.pointerType === "mouse" && event.button !== 0) return; setDragging(true); event.currentTarget.setPointerCapture(event.pointerId); fromPointer(event); }}
          onPointerMove={event => { if (dragging) fromPointer(event); }}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
        >
          {afterSlides?.length ? (
            <div className="ba-after-stack">
              {afterSlides.map((slide, index) => {
                const active = index === activeSlideIndex;
                return (
                  <div
                    key={slide.id}
                    className="ba-after-slide"
                    data-active={active ? "" : undefined}
                    aria-hidden={!active || undefined}
                  >
                    <img
                      src={slide.src}
                      alt={active ? slide.alt : ""}
                      width={1344}
                      height={756}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                );
              })}
            </div>
          ) : (
            <img src={pair.after.src} alt={pair.after.alt} width={1344} height={756} loading="lazy" decoding="async" />
          )}
          <img src={pair.before.src} alt={pair.before.alt} width={1344} height={756} loading="lazy" decoding="async" className="ba-before" />
          <span className="ba-tag left-4" style={{ opacity: cut > 12 ? 1 : 0 }}>Before</span>
          <span className="ba-tag right-4" style={{ opacity: cut < 88 ? 1 : 0 }}>After</span>
          <div className="ba-handle" aria-hidden="true">
            <span className="ba-knob"><ExpandIcon size={20} style={{ rotate: "45deg" }} /></span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            value={Math.round(cut)}
            onChange={event => setCut(Number(event.target.value))}
            aria-label={`Compare before and after: ${pair.label}`}
            aria-valuetext={`${Math.round(cut)}% before`}
          />
        </div>
        {chin}
      </div>
      {!hideCaption && (
        <figcaption className="mt-4 flex flex-col gap-1">
          {compactCaption ? (
            <span className="text-sm text-muted-foreground">{captionText}</span>
          ) : (
            <span className="text-ink-soft">{pair.caption}</span>
          )}
        </figcaption>
      )}
    </figure>
  );
}

export function BeforeAfterStudio({ initial = "tint", value, onChange, only, showPicker = true, compactCaption = false, className }) {
  const pairs = only ? PAIRS.filter(pair => only.includes(pair.id)) : PAIRS;
  const [internal, setInternal] = React.useState(initial);
  const active = value ?? internal;
  const setActive = onChange ?? setInternal;
  const pair = pairs.find(entry => entry.id === active) || pairs[0];
  return (
    <div className={cn("flex flex-col gap-5", className)}>
      {showPicker && pairs.length > 1 && (
        <ButtonGroup
          label="Pick a before and after"
          options={pairs.map(entry => ({ value: entry.id, label: entry.label, icon: entry.icon }))}
          value={pair.id}
          onChange={setActive}
          collapse="fit"
          shape="round"
          className="w-fit max-w-full"
        />
      )}
      <BeforeAfterSlider key={pair.id} pair={pair} compactCaption={compactCaption} />
    </div>
  );
}
