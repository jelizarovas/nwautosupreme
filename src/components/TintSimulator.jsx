import * as React from "react";
import { Badge, Button, ButtonGroup } from "@jel/ui";
import { catalogue } from "../lib/catalogue.js";
import { TINT_SHADES, TINT_VEHICLES, tintQuote } from "../lib/pricing.js";
import { useQuote } from "../lib/quote.jsx";
import { Price, SectionHead } from "./ui.jsx";
import { CheckIcon, WarrantyRibbonIcon } from "../icons/automotive-icons.jsx";
import tintBefore from "../assets/studio/tint-before.jpg";
import windowMask from "../assets/studio/tint-window-mask.png";
import tintSuvBefore from "../assets/studio/tint-suv-before.jpg";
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

// Scroll progression order: lightest (50%) as the window enters, darkening to limo (5%) as you scroll past.
const SCROLL_SHADES = ["50", "35", "20", "15", "5"];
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

// Darkens the real side glass of tint-before.jpg inside a frameless rearview mirror whose
// reflected scene shifts smoothly on scroll while stepping through tint shades until manually picked.
export function TintSimulator({ headingId, heading }) {
  const { openQuote } = useQuote();
  const clipId = `mirror-clip-${React.useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const rootRef = React.useRef(null);
  const mirrorRef = React.useRef(null);
  const manualLockedRef = React.useRef(false);
  const dragRef = React.useRef(null);
  const [shade, setShade] = React.useState("35");
  const [vehicle, setVehicle] = React.useState("sedan");
  const [aim, setAim] = React.useState(DEFAULT_AIM);
  const [dragging, setDragging] = React.useState(false);
  const quote = tintQuote(catalogue, { shade, vehicle });
  const { clipPathD, bezelPathD } = React.useMemo(() => mirrorQuadPaths(aim.yaw, aim.pitch), [aim.yaw, aim.pitch]);
  const aimChanged = Math.abs(aim.yaw - DEFAULT_AIM.yaw) > 1.5 || Math.abs(aim.pitch - DEFAULT_AIM.pitch) > 1;

  const handleShadeChange = React.useCallback(next => {
    manualLockedRef.current = true;
    setShade(next);
  }, []);

  const handleVehicleChange = React.useCallback(next => {
    manualLockedRef.current = true;
    setVehicle(next);
  }, []);

  // Drag the mirror left/right (and slightly up/down) on desktop; double-click or tap Reset to recenter.
  const onMirrorDown = React.useCallback(e => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (typeof window !== "undefined" && !window.matchMedia("(min-width: 768px)").matches) return;
    if (e.target.closest?.("button")) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: aim.yaw, pitch: aim.pitch };
    setDragging(true);
  }, [aim.yaw, aim.pitch]);

  const onMirrorMove = React.useCallback(e => {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    setAim({
      yaw: clampAim(drag.yaw + dx * 0.09, -22, 22),
      pitch: clampAim(drag.pitch - dy * 0.04, -7, 7),
    });
  }, []);

  const onMirrorUp = React.useCallback(e => {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    dragRef.current = null;
    setDragging(false);
  }, []);

  const onMirrorReset = React.useCallback(() => setAim(DEFAULT_AIM), []);

  // Drive the enclosing window-tint section's glass tint opacity and seating height (sedan vs SUV).
  React.useEffect(() => {
    const band = rootRef.current?.closest(".surface-glass");
    if (!band) return;
    band.style.setProperty("--tint-darkness", String(quote.darkness));
    band.dataset.vehicle = vehicle;
  }, [quote.darkness, vehicle]);

  // Drive 10-80-10 mirror reflection parallax, glass glare sweep, and scroll-stepped tint shades.
  // Gated by IntersectionObserver so zero scroll work runs while the tint section is offscreen.
  React.useEffect(() => {
    if (typeof window === "undefined") return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const target = rootRef.current || mirrorRef.current;
    if (!target) return undefined;

    let raf = 0;
    let listening = false;
    let lastEased = "";
    const update = () => {
      raf = 0;
      const el = mirrorRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const center = rect.top + rect.height / 2;
      // -1 at bottom of viewport, 0 at center, +1 at top of viewport
      const p = Math.max(-1, Math.min(1, (vh / 2 - center) / (vh / 2)));
      // 10-80-10 curve: calm and dead-centered across the middle 80%, fast sweep in the outer 10% edges.
      const abs = Math.abs(p);
      const edge = abs <= 0.65 ? 0 : ((abs - 0.65) / 0.35) ** 2;
      const eased = (Math.sign(p) * (0.04 * abs + 0.96 * edge)).toFixed(4);
      if (eased !== lastEased) {
        lastEased = eased;
        el.style.setProperty("--mirror-p", eased);
      }

      if (!manualLockedRef.current && rect.bottom > 0 && rect.top < vh) {
        // Step cleanly through all 5 shades across the middle of viewport travel (-0.55..+0.55).
        const norm = Math.max(0, Math.min(0.9999, (p + 0.55) / 1.1));
        const nextShade = SCROLL_SHADES[Math.floor(norm * SCROLL_SHADES.length)];
        React.startTransition(() => {
          setShade(prev => (prev === nextShade ? prev : nextShade));
        });
      }
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    const attach = () => {
      if (listening) return;
      listening = true;
      update();
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll, { passive: true });
    };
    const detach = () => {
      if (!listening) return;
      listening = false;
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        entries => {
          if (entries[0]?.isIntersecting) attach();
          else detach();
        },
        { rootMargin: "200px 0px" },
      );
      io.observe(target);
      return () => {
        io.disconnect();
        detach();
      };
    }
    attach();
    return detach;
  }, []);

  return (
    <div ref={rootRef} className="mx-auto flex w-full max-w-[60rem] flex-col gap-5">
      <div className="mirror-top-title flex flex-wrap items-center justify-between gap-4">
        {heading ? <SectionHead id={headingId} title={heading} /> : <span />}
        <ButtonGroup
          label="Vehicle"
          options={TINT_VEHICLES.map(entry => ({ value: entry.id, label: entry.label }))}
          value={vehicle}
          onChange={handleVehicleChange}
          size="lg"
          collapse="segments"
          shape="round"
          className="mirror-vehicle-toggle"
        />
      </div>
      <div className="mirror-rig">
        <MirrorMount />
        <div
          className="mirror-head"
          data-dragging={dragging ? "" : undefined}
          style={{
            "--mirror-pan": `${(aim.yaw + 8.5).toFixed(2)}`,
            "--mirror-tilt-y": `${(aim.pitch - 1.2).toFixed(2)}`,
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
            ref={mirrorRef}
            className="mirror-glass"
            style={{ "--darkness": quote.darkness, "--mirror-clip": `url(#${clipId})` }}
            onPointerDown={onMirrorDown}
            onPointerMove={onMirrorMove}
            onPointerUp={onMirrorUp}
            onPointerCancel={onMirrorUp}
            onDoubleClick={onMirrorReset}
            title="Drag to adjust mirror angle (double-click to reset)"
          >
            <div className="mirror-scene">
              <div className="mirror-track" data-vehicle={vehicle}>
                <div className="mirror-slide" aria-hidden={vehicle !== "sedan"} style={{ "--mask": `url("${windowMask}")` }}>
                  <img
                    src={tintBefore}
                    alt={vehicle === "sedan" ? `Silver sedan with side windows previewed at ${quote.shade.short || quote.shade.label} tint` : ""}
                    width={1344}
                    height={756}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                  />
                  <div className="tint-film" aria-hidden="true" />
                  <div className="tint-glare" aria-hidden="true" />
                </div>
                <div className="mirror-slide mirror-slide-suv" aria-hidden={vehicle !== "suv"} style={{ "--mask": `url("${suvWindowMask}")` }}>
                  <img
                    src={tintSuvBefore}
                    alt={vehicle === "suv" ? `Silver SUV with side windows previewed at ${quote.shade.short || quote.shade.label} tint` : ""}
                    width={1344}
                    height={756}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                  />
                  <div className="tint-film" aria-hidden="true" />
                  <div className="tint-glare" aria-hidden="true" />
                </div>
              </div>
            </div>
            <div className="mirror-glass-dim" aria-hidden="true" />
            <div className="mirror-glass-glare" aria-hidden="true" />
            {aimChanged && (
              <button type="button" className="mirror-reset" onClick={onMirrorReset}>
                Reset angle
              </button>
            )}
            <svg className="mirror-bezel" viewBox="0 0 1000 417" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <path d={bezelPathD} fill="none" stroke="rgb(5 7 12 / 0.68)" strokeWidth="10" />
              <path d={bezelPathD} fill="none" stroke="rgb(255 255 255 / 0.22)" strokeWidth="2.4" />
            </svg>
          </div>

          {/* Shade controls docked to the lower chin of the mirror like OEM mirror buttons */}
          <div className="mirror-chin">
            <ButtonGroup
              label="Tint shade"
              options={TINT_SHADES.map(entry => ({
                value: entry.id,
                label: entry.short || entry.label,
                ariaLabel: entry.vlt > 24 ? `${entry.short || entry.label}, WA front legal` : `${entry.short || entry.label}, rear windows only in WA`,
                icon: entry.vlt > 24 ? CheckIcon : undefined,
              }))}
              value={shade}
              onChange={handleShadeChange}
              size="lg"
              collapse="fit"
              maxSegments={5}
              shape="round"
              className="w-fit max-w-full"
            />
          </div>
        </div>
      </div>

      <div className="mirror-heading flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pt-1">
        <div className="mirror-chips flex flex-wrap items-center gap-2.5">
          <Badge tone="neutral" size="lg" icon={WarrantyRibbonIcon}>Lifetime warranty</Badge>
          {quote.frontLegal
            ? <Badge tone="neutral" size="lg" icon={CheckIcon} className="transition-all duration-300">WA front legal</Badge>
            : <Badge tone="neutral" size="lg" className="transition-all duration-300">Rear only in WA</Badge>}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <Price amount={quote.price} className="text-3xl sm:text-4xl" live />
          <Button
            label="Quote"
            emphasis="solid"
            size="lg"
            className="rounded-full"
            onPress={() => openQuote({ service: quote.service, notes: quote.notes })}
          />
        </div>
      </div>
    </div>
  );
}
