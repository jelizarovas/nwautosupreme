import * as React from "react";
import { cn } from "@jel/ui";
import { PAIRS } from "../lib/before-after-pairs.js";
import { useNearViewport } from "../lib/use-near-viewport.js";

const DETAILS = { leather: "Seat detail", wheels: "Wheel lip", taillights: "Lens detail" };

export function BeforeAfterSlider({ pair, afterSlides, afterId, initialCut = 50, compactCaption = false, hideCaption = false, chin, className }) {
  const [cut, setCut] = React.useState(initialCut);
  const [zoomed, setZoomed] = React.useState(false);
  const previewId = React.useId();
  const figure = React.useRef(null);
  const loadPhotos = useNearViewport(figure);

  React.useEffect(() => {
    setCut(initialCut);
    setZoomed(false);
  }, [pair.id, initialCut]);

  React.useEffect(() => {
    if (afterId) setCut(current => current > 70 ? initialCut : current);
  }, [afterId, initialCut]);

  const after = afterSlides?.find(slide => slide.id === afterId) || afterSlides?.[0] || pair.after;
  const captionText = after.shortCaption || pair.shortCaption || pair.caption;
  const detail = DETAILS[pair.id];
  const zoomControl = detail && (
    <button
      type="button"
      className="ba-zoom"
      aria-controls={previewId}
      aria-pressed={zoomed}
      aria-label={`${detail} zoom: ${after.label || pair.label}`}
      onClick={() => setZoomed(current => !current)}
    >
      <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <circle cx="10" cy="10" r="7.25" />
        <path d="m15.25 15.25 6 6M7 10h6" />
        {!zoomed && <path d="M10 7v6" />}
      </svg>
      {detail}
    </button>
  );

  return (
    <figure ref={figure} className={cn("ba-figure m-0", className)}>
      <div className="ba-frame">
        <div id={previewId} className="ba" style={{ "--cut": `${cut}%` }} data-pair={pair.id} data-zoomed={zoomed || undefined}>
          {loadPhotos && <>
            <img src={after.src} alt={after.alt} width={1344} height={756} loading="lazy" decoding="async" />
            <div className="ba-before">
              <img src={pair.before.src} alt={pair.before.alt} width={1344} height={756} loading="lazy" decoding="async" />
            </div>
          </>}
          <div className="ba-labels" aria-hidden="true">
            <span><span className="ba-tag">Before</span></span>
            <span><span className="ba-tag">After</span></span>
          </div>
          <div className="ba-handle" aria-hidden="true">
            <span className="ba-knob">
              <svg width="26" height="20" viewBox="0 0 26 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="m8 6-4 4 4 4m10-8 4 4-4 4M13 4v12" />
              </svg>
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            value={cut}
            onChange={event => setCut(Number(event.target.value))}
            aria-label={`Compare before and after: ${after.label || pair.label}`}
            aria-valuetext={`${cut}% before, ${100 - cut}% after`}
          />
        </div>
        {hideCaption && zoomControl ? <div className="ba-tools">{chin}{zoomControl}</div> : chin}
      </div>
      {!hideCaption && (
        <figcaption className="ba-tools">
          <span className={compactCaption ? "text-sm text-muted-foreground" : "text-ink-soft"}>
            Preview: {compactCaption ? captionText : pair.caption}
          </span>
          {zoomControl}
        </figcaption>
      )}
    </figure>
  );
}

export function BeforeAfterStudio({ id }) {
  const pair = PAIRS.find(entry => entry.id === id);
  return <BeforeAfterSlider key={id} pair={pair} initialCut={id === "leather" ? 28 : 50} />;
}
