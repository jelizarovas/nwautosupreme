import * as React from "react";
import { Button } from "@jel/ui";
import { catalogue } from "../lib/catalogue.js";
import { TINT_SHADES, TINT_UNDECIDED, TINT_VEHICLES, tintQuote } from "../lib/pricing.js";
import { useQuote } from "../lib/quote.jsx";
import { useNearViewport } from "../lib/use-near-viewport.js";
import { Price, SectionHead } from "./ui.jsx";
import { ChevronRightIcon } from "../icons/automotive-icons.jsx";
import tintBefore from "../assets/studio/tint-before.webp";
import windowMask from "../assets/studio/tint-window-mask.png";
import tintSuvBefore from "../assets/studio/tint-suv-before.webp";
import suvWindowMask from "../assets/studio/tint-suv-window-mask.png";
import mirrorMountImg from "../assets/studio/mirror-mount.webp";

// Photorealistic OEM rain-sensor housing + ball-joint mounting stalk emerging from the frit band.
function MirrorMount() {
  return (
    <img
      src={mirrorMountImg}
      alt=""
      aria-hidden="true"
      width={280}
      height={569}
      loading="lazy"
      decoding="async"
      draggable={false}
      className="mirror-mount"
    />
  );
}

const DEFAULT_AIM = { yaw: -8.5, pitch: 1.2 };
const MIRROR_W = 1000;
const MIRROR_H = 417;
const clampAim = (v, min, max) => Math.max(min, Math.min(max, v));

// Build a rounded-corner trapezoid in isotropic 1000x417 space, then scale X/Y into [0..1] for the
// objectBoundingBox clipPath so the clip and the bezel stroke match to the sub-pixel at every corner.
function mirrorQuadPaths(yaw, pitch) {
  const W = MIRROR_W;
  const H = MIRROR_H;
  const t = yaw / 22; // -1..+1
  const v = pitch / 7; // -1..+1
  const insetX = Math.abs(t) * 0.032;
  const pinchL = Math.max(0, -t) * 0.075;
  const pinchR = Math.max(0, t) * 0.075;
  const pitchShift = v * 0.025;
  const taper = 0.016;
  const pts = [
    [insetX * W, Math.max(0, pinchL + Math.max(0, pitchShift)) * H],
    [(1 - insetX) * W, Math.max(0, pinchR + Math.max(0, pitchShift)) * H],
    [(1 - insetX - taper) * W, Math.min(1, 1 - pinchR + Math.min(0, pitchShift)) * H],
    [(insetX + taper) * W, Math.min(1, 1 - pinchL + Math.min(0, pitchShift)) * H],
  ];
  const radii = [28, 28, 44, 44];
  const seg = (a, b, dist) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const f = Math.min(0.4, dist / len);
    return [a[0] + dx * f, a[1] + dy * f];
  };
  const bezel = [];
  const clip = [];
  for (let i = 0; i < 4; i++) {
    const prev = pts[(i + 3) % 4];
    const curr = pts[i];
    const next = pts[(i + 1) % 4];
    const p1 = seg(curr, prev, radii[i]);
    const p2 = seg(curr, next, radii[i]);
    const cmd = i === 0 ? "M" : "L";
    bezel.push(`${cmd}${p1[0].toFixed(2)} ${p1[1].toFixed(2)} Q${curr[0].toFixed(2)} ${curr[1].toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`);
    clip.push(`${cmd}${(p1[0] / W).toFixed(5)} ${(p1[1] / H).toFixed(5)} Q${(curr[0] / W).toFixed(5)} ${(curr[1] / H).toFixed(5)} ${(p2[0] / W).toFixed(5)} ${(p2[1] / H).toFixed(5)}`);
  }
  bezel.push("Z");
  clip.push("Z");
  return { clipPathD: clip.join(" "), bezelPathD: bezel.join(" ") };
}

const VEHICLE_PHOTOS = {
  sedan: { photo: tintBefore, mask: windowMask },
  suv: { photo: tintSuvBefore, mask: suvWindowMask },
};
const SHADE_OPTIONS = [...TINT_SHADES, TINT_UNDECIDED];

function ShadeRow({ label, value, onChange }) {
  const name = React.useId();
  return (
    <fieldset className="mirror-shade-row">
      <legend>{label}</legend>
      <div className="mirror-shades">
        {SHADE_OPTIONS.map(option => (
          <label key={option.id}>
            <input
              type="radio"
              name={name}
              value={option.id}
              checked={value === option.id}
              onChange={() => onChange(option.id)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const AIM_KEYS = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

function adjustAim(origin, horizontal, vertical) {
  return {
    yaw: clampAim(origin.yaw + horizontal, -22, 22),
    pitch: clampAim(origin.pitch + vertical, -7, 7),
  };
}

export function TintSimulator({ headingId, heading, renderInstall }) {
  const { openQuote, lines } = useQuote();
  const saved = lines.find(line => line.group === "Tint coverage");
  const savedVehicle = TINT_VEHICLES.find(entry => entry.item === saved?.item)?.id ?? "sedan";
  const clipId = `mirror-clip-${React.useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const rootRef = React.useRef(null);
  const loadPhotos = useNearViewport(rootRef);
  const dragRef = React.useRef(null);
  const [frontShade, setFrontShade] = React.useState(saved?.frontShade);
  const [rearShade, setRearShade] = React.useState(saved?.rearShade);
  const [separate, setSeparate] = React.useState(saved?.frontShade !== saved?.rearShade);
  const mixed = frontShade !== rearShade;
  function setBoth(shade) {
    setFrontShade(shade);
    setRearShade(shade);
  }
  const [vehicle, setVehicle] = React.useState(savedVehicle);
  React.useEffect(() => {
    setVehicle(savedVehicle);
    setFrontShade(saved?.frontShade);
    setRearShade(saved?.rearShade);
    setSeparate(saved?.frontShade !== saved?.rearShade);
  }, [savedVehicle, saved?.id, saved?.frontShade, saved?.rearShade]);
  const [aim, setAim] = React.useState(DEFAULT_AIM);
  const [dragging, setDragging] = React.useState(false);
  const quote = tintQuote(catalogue, { frontShade, rearShade, vehicle });
  const { clipPathD, bezelPathD } = React.useMemo(() => mirrorQuadPaths(aim.yaw, aim.pitch), [aim]);
  const aimChanged = aim.yaw !== DEFAULT_AIM.yaw || aim.pitch !== DEFAULT_AIM.pitch;
  const example = !frontShade && !rearShade;
  const preview = example ? tintQuote(catalogue, { vehicle, shade: "35" }) : quote;
  const darkness = (preview.front.darkness + preview.rear.darkness) / 2;

  function onMirrorDown(event) {
    if (event.pointerType !== "mouse" || event.button !== 0 || event.target !== event.currentTarget) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY, aim };
    setDragging(true);
  }

  function onMirrorMove(event) {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    setAim(adjustAim(drag.aim, (event.clientX - drag.x) * 0.09, (drag.y - event.clientY) * 0.04));
  }

  function onMirrorUp(event) {
    if (dragRef.current?.id !== event.pointerId) return;
    dragRef.current = null;
    setDragging(false);
  }

  function onMirrorKey(event) {
    if (!Object.hasOwn(AIM_KEYS, event.key)) return;
    event.preventDefault();
    const [horizontal, vertical] = AIM_KEYS[event.key];
    setAim(current => adjustAim(current, horizontal, vertical));
  }

  React.useEffect(() => {
    const band = rootRef.current?.closest(".surface-glass");
    if (!band) return;
    band.style.setProperty("--tint-darkness", String(darkness));
    band.dataset.vehicle = vehicle;
  }, [darkness, vehicle]);

  return (
    <div ref={rootRef} className="mirror-configurator mx-auto flex w-full max-w-[60rem] flex-col gap-5">
      <div className="mirror-top-title flex flex-wrap items-center justify-between gap-4">
        {heading && <SectionHead id={headingId} title={heading} />}
        <fieldset className="mirror-vehicle-toggle">
          <legend className="sr-only">Vehicle</legend>
          {TINT_VEHICLES.map(entry => (
            <label key={entry.id}>
              <input className="sr-only" type="radio" name={`${clipId}-vehicle`} value={entry.id}
                checked={vehicle === entry.id} onChange={() => setVehicle(entry.id)} />
              <span>{entry.label}</span>
            </label>
          ))}
        </fieldset>
      </div>
      <div className="mirror-rig">
        <MirrorMount />
        <div
          className="mirror-head"
          data-dragging={dragging ? "" : undefined}
          style={{
            "--mirror-pan": aim.yaw - DEFAULT_AIM.yaw,
            "--mirror-tilt-y": aim.pitch - DEFAULT_AIM.pitch,
            "--mirror-shadow-x": `${(aim.yaw * 1.15).toFixed(1)}px`,
          }}
        >
          <svg className="mirror-clip-defs" width="0" height="0" aria-hidden="true" focusable="false">
            <defs>
              <clipPath id={clipId} clipPathUnits="objectBoundingBox">
                <path d={clipPathD} />
              </clipPath>
            </defs>
          </svg>
          <svg
            className="mirror-shadow"
            viewBox={`0 0 ${MIRROR_W} ${MIRROR_H}`}
            preserveAspectRatio="none"
            aria-hidden="true"
            focusable="false"
          >
            <path d={bezelPathD} fill="#000000" />
          </svg>
          <div
            className="mirror-glass"
            style={{
              "--front-darkness": preview.front.darkness,
              "--rear-darkness": preview.rear.darkness,
              "--mirror-clip": `url(#${clipId})`,
            }}
          >
            <div className="mirror-scene">
              <div className="mirror-track" data-vehicle={vehicle}>
                {loadPhotos && TINT_VEHICLES.map(option => (
                  <div
                    key={option.id}
                    className={`mirror-slide mirror-slide-${option.id}`}
                    aria-hidden={vehicle !== option.id}
                    style={{ "--mask": `url("${VEHICLE_PHOTOS[option.id].mask}")` }}
                  >
                    <img
                      src={VEHICLE_PHOTOS[option.id].photo}
                      alt={`Silver ${option.label}. Front side windows: ${preview.front.label}. Rear windows: ${preview.rear.label}.`}
                      width={1344}
                      height={756}
                      loading="lazy"
                      fetchPriority={vehicle === option.id ? "auto" : "low"}
                      decoding="async"
                      draggable={false}
                    />
                    <div className="tint-film" aria-hidden="true" />
                  </div>
                ))}
              </div>
            </div>
            <div className="mirror-glass-dim" aria-hidden="true" />
            <div className="mirror-glass-glare" aria-hidden="true" />
            <button
              type="button"
              className="mirror-aim"
              data-adjusted={aimChanged ? "" : undefined}
              aria-label="Adjust mirror with arrow keys. Press Enter to reset angle."
              title="Drag to adjust mirror angle. Double-click to reset."
              onPointerDown={onMirrorDown}
              onPointerMove={onMirrorMove}
              onLostPointerCapture={onMirrorUp}
              onKeyDown={onMirrorKey}
              onClick={event => {
                if (event.target !== event.currentTarget || event.detail === 0 || event.detail === 2) setAim(DEFAULT_AIM);
              }}
            >
              <span>{aimChanged ? "Reset angle" : "Use arrows to adjust"}</span>
            </button>
            <svg className="mirror-bezel" viewBox="0 0 1000 417" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <defs>
                <linearGradient id={`${clipId}-edge`} x2="0" y2="1">
                  <stop stopColor="#edf5ff" />
                  <stop offset=".25" stopColor="#8b97a5" />
                  <stop offset=".75" stopColor="#242d3a" />
                  <stop offset="1" stopColor="#b6c4d4" />
                </linearGradient>
              </defs>
              <path d={bezelPathD} fill="none" stroke="#101722" strokeWidth="11" />
              <path d={bezelPathD} fill="none" stroke={`url(#${clipId}-edge)`} strokeWidth="3" />
            </svg>
          </div>
        </div>
      </div>
      <div className="mirror-controls">
        <ShadeRow
          label={
            <button
              type="button"
              className="mirror-split"
              aria-expanded={separate}
              onClick={() => setSeparate(open => !open)}
            >
              {separate ? "Front side" : mixed ? "Mixed shades" : "All windows"}
              <ChevronRightIcon size={17} aria-hidden="true" />
              <span className="sr-only">{separate ? "Collapse separate controls" : "Set front and rear separately"}</span>
            </button>
          }
          value={separate || !mixed ? frontShade : null}
          onChange={separate ? setFrontShade : setBoth}
        />
        {separate && <ShadeRow label="Rear windows" value={rearShade} onChange={setRearShade} />}
      </div>
      <div className="mirror-heading flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div>
          <p className="font-semibold">{quote.service}</p>
          <p className="text-sm">{example ? "35% preview only. Choose a shade or ask Carlos." : mixed && !separate ? `Front: ${quote.front.label} · Rear: ${quote.rear.label}` : "Lower percentages mean darker film. Actual shade depends on your glass."}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <Price amount={quote.price} className="text-3xl sm:text-4xl" live />
          <Button
            label={saved ? "Update estimate" : "Add to estimate"}
            emphasis="solid"
            size="lg"
            className="rounded-full"
            onPress={() => openQuote({
              picks: [{ id: quote.item, frontShade: quote.front.id, rearShade: quote.rear.id }],
            })}
          />
        </div>
      </div>
      {renderInstall?.(quote.item)}
    </div>
  );
}
