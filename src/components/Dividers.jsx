// Sculpted section dividers: a windshield roofline with its ceramic frit, a stitched dashboard sweep, a door
// character line. Each is decorative (aria-hidden), full-bleed, and overlaps the section edge it sits on.
//
// The SVG is drawn in real pixels: the viewBox tracks the rendered width, so frit dots stay round, stitches
// stay 7px long and every line stays crisp at any width (preserveAspectRatio="none" only matters for the
// first frame, before the width is measured). Curves are gentle and scale with the width.
//
// The seam and the character line can paint the panels on either side (`from` above, `to` below), so the
// colour boundary between two sections follows the curve instead of a straight edge. Colour comes from CSS
// tokens (see "Section dividers" in styles.css), so one SVG reads correctly in light, dark and the studio bands.
import * as React from "react";
import { cn } from "@jel/ui";
import dashVent from "../assets/textures/dash-vent.webp";

// A stable, url()-safe id for SVG references (React's ids carry colons or guillemets).
function useSvgId(name) {
  return `${name}-${React.useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

// The divider's rendered width in CSS pixels, kept current as the layout changes.
function useWidth(ref) {
  const [width, setWidth] = React.useState(1440);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const measure = () => {
      const next = Math.round(el.getBoundingClientRect().width);
      if (next > 0) setWidth(next);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const px = n => Math.round(n * 100) / 100;

// Panel colours a seam or character line can paint on either side of its curve.
const PANELS = {
  base: "hsl(var(--background))",
  page: "var(--page-bg)",
  surface: "var(--ui-surface-2)",
  studio: "var(--frit-ink)",
  glass: "#111622",
  dash: "#141821",
};
const panel = name => (name ? PANELS[name] || name : undefined);

function DividerSvg({ width, height, children }) {
  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" focusable="false">
      {children}
    </svg>
  );
}

// Fill above and below a curve, so the boundary between two panels follows it.
function PanelFills({ curve, width, height, from, to }) {
  return (
    <>
      {from && <path className="divider-from" d={`M0 0 L${curve.slice(1)} L${width} 0 Z`} />}
      {to && <path className="divider-to" d={`M0 ${height} L${curve.slice(1)} L${width} ${height} Z`} />}
    </>
  );
}

// ---------- 1. Windshield roofline + ceramic frit ----------
// The top edge of a windshield: a solid ceramic band whose edge arcs like the roofline, then seven staggered
// rows of dots that shrink as they leave it, each row following the arc. Unflipped, the band sits at the
// bottom (entering a dark glass section); flipped, it sits at the top (leaving one).
const FRIT_PITCH = 16;
const FRIT_WAVE = 2.6;
const FRIT_GAP = 3.5;
const FRIT_BAND = 78;
const FRIT_HEIGHT = 228;
const FRIT_ROWS = [
  { rise: 4.8 + FRIT_GAP - FRIT_WAVE, r: 4.8, offset: FRIT_PITCH / 2 },
  { rise: 19.0, r: 4.4, offset: 0 },
  { rise: 32.5, r: 4.1, offset: FRIT_PITCH / 2 },
  { rise: 45.5, r: 3.2, offset: 0 },
  { rise: 58.0, r: 2.4, offset: FRIT_PITCH / 2 },
  { rise: 70.0, r: 1.6, offset: 0 },
  { rise: 81.5, r: 1.0, offset: FRIT_PITCH / 2 },
];

// One path of circles (arc pairs) per row keeps the DOM small.
const dot = (cx, cy, r) => `M${px(cx - r)} ${px(cy)}a${r} ${r} 0 1 0 ${px(2 * r)} 0a${r} ${r} 0 1 0 ${px(-2 * r)} 0`;

function fritGeometry(width) {
  const sag = clamp(width * 0.036, 18, 54);
  const base = FRIT_HEIGHT - FRIT_BAND;
  // Quadratic arc: base at both ends, `sag` higher at the centre.
  const edgeAt = x => base - sag * (1 - (2 * x / width - 1) ** 2);

  // SVG y increases downward: +wave is a valley under each first-row dot;
  // -wave is a rounded crest halfway between dots. The dot-bottom gap at
  // each valley is rise + wave - radius = FRIT_GAP.
  const frequency = 2 * Math.PI / FRIT_PITCH;
  const waveAt = x => edgeAt(x) - FRIT_WAVE * Math.cos(frequency * (x - width / 2));
  const slopeAt = x => 4 * sag / width * (2 * x / width - 1)
    + FRIT_WAVE * frequency * Math.sin(frequency * (x - width / 2));
  // Cubic Hermite interpolation every quarter-period preserves the analytic
  // tangent at every join, including both extrema. Extend the roofline beyond
  // the clipped viewport rather than flattening it and introducing end kinks.
  const step = FRIT_PITCH / 4;
  const startX = width / 2 - Math.ceil((width / 2) / FRIT_PITCH) * FRIT_PITCH - FRIT_PITCH;
  let arc = `M${px(startX)} ${px(waveAt(startX))}`;
  for (let x = startX; x <= width + FRIT_PITCH; x += step) {
    const endX = x + step;
    arc += ` C${px(x + step / 3)} ${px(waveAt(x) + slopeAt(x) * step / 3)}`;
    arc += ` ${px(endX - step / 3)} ${px(waveAt(endX) - slopeAt(endX) * step / 3)}`;
    arc += ` ${px(endX)} ${px(waveAt(endX))}`;
  }

  const rows = FRIT_ROWS.map(row => {
    let dots = "";
    let gloss = "";
    // Laid out from the centre so the pattern is symmetric under the arc.
    const first = width / 2 + row.offset - Math.ceil((width / 2 + row.offset) / FRIT_PITCH) * FRIT_PITCH;
    for (let x = first; x <= width + FRIT_PITCH; x += FRIT_PITCH) {
      const y = edgeAt(clamp(x, 0, width)) - row.rise;
      dots += dot(x, y, row.r);
      if (row.r > 2) gloss += dot(x - row.r * 0.34, y - row.r * 0.4, px(row.r * 0.3));
    }
    return { ...row, dots, gloss };
  });
  const outerSag = sag;
  const outerArc = `M0 ${FRIT_HEIGHT} Q${px(width / 2)} ${px(FRIT_HEIGHT - 2 * outerSag)} ${width} ${FRIT_HEIGHT}`;
  const highlightY = base + 22;
  const highlightArc = `M0 ${px(highlightY)} Q${px(width / 2)} ${px(highlightY - 2 * sag)} ${width} ${px(highlightY)}`;
  return { arc, outerArc, highlightArc, rows };
}

export function FritDivider({ flip = false, outer = "page", className }) {
  const ref = React.useRef(null);
  const width = useWidth(ref);
  const flareGradId = useSvgId("frit-flare");
  const flareBlurId = useSvgId("frit-blur");
  const { arc, outerArc, highlightArc, rows } = React.useMemo(() => fritGeometry(width), [width]);
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn("divider divider-frit", className)}
      data-flip={flip ? "" : undefined}
      style={{ "--h": `${FRIT_HEIGHT}px`, "--fill-from": panel(outer) }}
    >
      <DividerSvg width={width} height={FRIT_HEIGHT}>
        <defs>
          <linearGradient id={flareGradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="8%" stopColor="hsl(215 45% 92%)" stopOpacity="0" />
            <stop offset="50%" stopColor="hsl(215 45% 92%)" stopOpacity="0.14" />
            <stop offset="92%" stopColor="hsl(215 45% 92%)" stopOpacity="0" />
          </linearGradient>
          <filter id={flareBlurId} x="-5%" y="-80%" width="110%" height="260%">
            <feGaussianBlur stdDeviation="8" />
          </filter>
        </defs>
        {rows.map(row => (
          <React.Fragment key={row.rise}>
            <path className="frit-dot" d={row.dots} />
            {row.gloss && <path className="frit-gloss" d={row.gloss} />}
          </React.Fragment>
        ))}
        <path className="frit-band" d={`M${-FRIT_PITCH} ${FRIT_HEIGHT} L${arc.slice(1)} L${width + FRIT_PITCH * 2} ${FRIT_HEIGHT} Z`} />
        <path
          d={highlightArc}
          stroke={`url(#${flareGradId})`}
          strokeWidth="12"
          strokeLinecap="round"
          filter={`url(#${flareBlurId})`}
        />
        {outer && <path className="divider-from" d={`${outerArc} L${width} ${FRIT_HEIGHT + 2} L0 ${FRIT_HEIGHT + 2} Z`} />}
      </DividerSvg>
    </div>
  );
}

// ---------- 2. Dashboard / seat-bolster seam ----------
// A smooth sweeping curve where two panels meet: a 3D rolled bolster tuck (upper roll-in shadow, deep soft crease,
// lower pillowed catch-light) and a French double stitch either side. Every layer follows the same sculpted curve.
const SEAM_HEIGHT = 116;
const SEAM_MID = SEAM_HEIGHT / 2;
const STITCH_OFFSET = 16;
const ACCENTS = { blue: "hsl(var(--primary))", silver: "hsl(var(--muted-foreground))", ink: "hsl(var(--foreground))" };

function seamControlPoints(width, flip = false) {
  const s = clamp(width / 1440, 0.45, 1);
  const m = SEAM_MID;
  const y0 = m - 23.5 * s;
  const y1 = m + 21 * s;
  const y2 = m - 10.5 * s;
  const y3 = m + 15.5 * s;
  const segs = [
    [[0, y0], [width * 0.16, y0 + 21 * s], [width * 0.28, y1], [width * 0.42, y1]],
    [[width * 0.42, y1], [width * 0.56, y1], [width * 0.61, y2], [width * 0.72, y2]],
    [[width * 0.72, y2], [width * 0.83, y2], [width * 0.91, y3 - 5.2 * s], [width, y3]],
  ];
  if (!flip) return segs;
  // Mirror horizontally so the SVG path and CSS clip-path share the exact same coordinates.
  return segs
    .slice()
    .reverse()
    .map(seg => seg.slice().reverse().map(([x, y]) => [width - x, y]));
}

function seamCurve(width, flip = false) {
  const segs = seamControlPoints(width, flip);
  const [[x0, y0]] = segs[0];
  return [
    `M${px(x0)} ${px(y0)}`,
    ...segs.map(([, c1, c2, p3]) => `C${px(c1[0])} ${px(c1[1])} ${px(c2[0])} ${px(c2[1])} ${px(p3[0])} ${px(p3[1])}`),
  ].join(" ");
}

function evalCubic(p0, p1, p2, p3, t) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return [
    mt2 * mt * p0[0] + 3 * mt2 * t * p1[0] + 3 * mt * t2 * p2[0] + t2 * t * p3[0],
    mt2 * mt * p0[1] + 3 * mt2 * t * p1[1] + 3 * mt * t2 * p2[1] + t2 * t * p3[1],
  ];
}

// Responsive CSS polygon() matching seamCurve so a textured section below can clip cleanly right at the crease.
function seamClipPolygon(width, flip = false, samplesPerSeg = 20) {
  const segs = seamControlPoints(width, flip);
  const pts = [];
  segs.forEach((seg, si) => {
    const start = si === 0 ? 0 : 1;
    for (let i = start; i <= samplesPerSeg; i++) {
      const [x, y] = evalCubic(seg[0], seg[1], seg[2], seg[3], i / samplesPerSeg);
      pts.push(`${px((x / width) * 100)}% ${px(y)}px`);
    }
  });
  pts.push("100% 100%", "0% 100%");
  return `polygon(${pts.join(", ")})`;
}

// Wraps a textured section whose top edge is clipped directly along the wavy StitchSeam curve,
// so both sections' real background textures meet inside the 3D seam with zero flat untextured band.
export function SeamSection({ flip = false, className, style, children, ...props }) {
  const ref = React.useRef(null);
  const width = useWidth(ref);
  const clipPath = React.useMemo(() => seamClipPolygon(width, flip), [width, flip]);
  return (
    <section
      ref={ref}
      className={cn("seam-clipped-section", className)}
      style={{ ...style, clipPath }}
      {...props}
    >
      {children}
    </section>
  );
}

export function StitchSeam({ accent = "blue", flip = false, straight = false, rows = "both", overlap = "center", from, to, className }) {
  const ref = React.useRef(null);
  const width = useWidth(ref);
  const blurSoftId = useSvgId("seam-soft");
  const blurTightId = useSvgId("seam-tight");
  const height = straight ? (rows === "bottom" ? 36 : 56) : SEAM_HEIGHT;
  const curve = React.useMemo(
    () => (straight ? `M0 ${rows === "bottom" ? 10 : height / 2} L${width} ${rows === "bottom" ? 10 : height / 2}` : seamCurve(width, flip)),
    [straight, rows, width, height, flip],
  );
  const thread = ACCENTS[accent] || accent;
  const stitchOffsets = rows === "bottom" ? [STITCH_OFFSET] : [-STITCH_OFFSET, STITCH_OFFSET];
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn("divider divider-seam", overlap === "top" && "divider-seam-top", overlap === "bottom" && "divider-seam-bottom", className)}
      style={{ "--h": `${height}px`, "--thread": thread, "--fill-from": panel(from), "--fill-to": panel(to) }}
    >
      <DividerSvg width={width} height={height}>
        <defs>
          <filter id={blurSoftId} filterUnits="userSpaceOnUse" x="0" y="0" width={width} height={height}>
            <feGaussianBlur stdDeviation="4" />
          </filter>
          <filter id={blurTightId} filterUnits="userSpaceOnUse" x="0" y="0" width={width} height={height}>
            <feGaussianBlur stdDeviation="1.3" />
          </filter>
        </defs>
        <PanelFills curve={curve} width={width} height={height} from={from} to={to} />
        {/* Sculpted French-seam double lips grouped into 2 filter passes instead of 10 */}
        {rows !== "bottom" && (
          <>
            <g filter={`url(#${blurSoftId})`}>
              <path className="seam-upper-lip-body" d={curve} transform="translate(0 -8)" />
              <path className="seam-lower-outer-shade" d={curve} transform="translate(0 18)" />
              <path className="seam-lower-lip-crown" d={curve} transform="translate(0 7.5)" />
            </g>
            <g filter={`url(#${blurTightId})`}>
              <path className="seam-upper-tuck" d={curve} transform="translate(0 -15)" />
              <path className="seam-upper-lip-crown" d={curve} transform="translate(0 -8.5)" />
              <path className="seam-upper-lip-shade" d={curve} transform="translate(0 -2.5)" />
              <path className="seam-lower-tuck" d={curve} transform="translate(0 14)" />
              <path className="seam-lower-lip-shade" d={curve} transform="translate(0 2.8)" />
              <path className="seam-lower-lip-sheen" d={curve} transform="translate(0 7)" />
              <path className="seam-pucker" d={curve} />
            </g>
          </>
        )}
        {rows === "bottom" && <path className="seam-pucker" d={curve} filter={`url(#${blurTightId})`} />}
        <path className="seam-groove" d={curve} />
        {stitchOffsets.map(dy => (
          <g key={dy} transform={`translate(0 ${dy})`}>
            <path className="seam-hole" d={curve} />
            <path className="seam-thread-shadow" d={curve} transform="translate(0 1.2)" strokeDasharray="12 6" />
            <path className="seam-thread" d={curve} strokeDasharray="12 6" />
            <path className="seam-thread-sheen" d={curve} transform="translate(0 -0.5)" />
          </g>
        ))}
      </DividerSvg>
    </div>
  );
}

// ---------- 2b. Window weatherstrip seal ----------
// An automotive EPDM rubber window beltline seal: matte black rubber lip, recessed glass channel,
// subtle satin trim highlight, and cast shadow onto the door panel below.
const SEAL_HEIGHT = 84;
const SEAL_MID = SEAL_HEIGHT / 2;

function sealCurve(width) {
  const sag = clamp(width * 0.012, 6, 18);
  const m = SEAL_MID;
  return `M0 ${px(m + sag * 0.5)} Q${px(width * 0.5)} ${px(m - sag)} ${width} ${px(m + sag * 0.5)}`;
}

export function WeatherStrip({ from = "studio", to = "base", className }) {
  const ref = React.useRef(null);
  const width = useWidth(ref);
  const curve = React.useMemo(() => sealCurve(width), [width]);
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn("divider divider-seal", className)}
      style={{ "--h": `${SEAL_HEIGHT}px`, "--fill-from": panel(from), "--fill-to": panel(to) }}
    >
      <DividerSvg width={width} height={SEAL_HEIGHT}>
        <PanelFills curve={curve} width={width} height={SEAL_HEIGHT} from={from} to={to} />
        <path className="seal-shadow" d={curve} transform="translate(0 16)" />
        <path className="seal-rubber" d={curve} />
        <path className="seal-channel" d={curve} transform="translate(0 -7)" />
        <path className="seal-rubber-sheen" d={curve} transform="translate(0 3)" />
        <path className="seal-trim" d={curve} transform="translate(0 14.5)" />
      </DividerSvg>
    </div>
  );
}

// ---------- 2c. Sculpted horizontal fender flare ----------
// Three distinct automotive light planes: a bright specular shoulder highlight, a wide cleanly lit flare face,
// and a darker stepped flat return lip dropping straight into the deep black wheel-well threshold.
const FENDER_HEIGHT = 116;

export function FenderFlare({ from = "base", to = "studio", className }) {
  const ref = React.useRef(null);
  const width = useWidth(ref);
  const hiId = useSvgId("flare-hi");
  const faceId = useSvgId("flare-face");
  const flatId = useSvgId("flare-flat");

  // Plane boundaries: body (0..18) -> highlight ridge (18..26) -> wide flare face (26..74) -> flat return (74..100) -> black (100..116)
  const yHi = 18;
  const yFace = 26;
  const yFlat = 74;
  const yBlack = 100;

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn("divider divider-fender", className)}
      style={{ "--h": `${FENDER_HEIGHT}px`, "--fill-from": panel(from), "--fill-to": panel(to) }}
    >
      <DividerSvg width={width} height={FENDER_HEIGHT}>
        <defs>
          <linearGradient id={hiId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(var(--tex-light) / 0)" />
            <stop offset="45%" stopColor="hsl(var(--tex-light) / 0.72)" />
            <stop offset="100%" stopColor="hsl(var(--tex-light) / 0.25)" />
          </linearGradient>
          <linearGradient id={faceId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(var(--tex-light) / 0.22)" />
            <stop offset="65%" stopColor="hsl(var(--tex-shade) / 0.06)" />
            <stop offset="100%" stopColor="hsl(var(--tex-shade) / 0.14)" />
          </linearGradient>
          <linearGradient id={flatId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(var(--tex-shade) / 0.34)" />
            <stop offset="100%" stopColor="hsl(var(--tex-shade) / 0.56)" />
          </linearGradient>
        </defs>
        {/* Base body extends down through the lit planes so both light and dark themes stay native */}
        <rect className="divider-from" x="0" y="0" width={width} height={yBlack} />
        {/* 1. Bright specular shoulder highlight */}
        <rect x="0" y={yHi} width={width} height={yFace - yHi} style={{ fill: `url(#${hiId})` }} />
        {/* 2. Wide lit flare face */}
        <rect x="0" y={yFace} width={width} height={yFlat - yFace} style={{ fill: `url(#${faceId})` }} />
        {/* 3. Darker stepped flat return plane before black */}
        <rect x="0" y={yFlat} width={width} height={yBlack - yFlat} style={{ fill: `url(#${flatId})` }} />
        <path className="fender-ridge" d={`M0 ${yFlat} L${width} ${yFlat}`} />
        {/* 4. Deep black wheel well / cabin shadow */}
        <rect className="divider-to" x="0" y={yBlack} width={width} height={FENDER_HEIGHT - yBlack} />
        <path className="fender-edge" d={`M0 ${yBlack} L${width} ${yBlack}`} />
      </DividerSvg>
    </div>
  );
}

// ---------- 4. Side dashboard air vents ----------
// Tightly cropped photorealistic vertical AC vents tucked into the outer margins of the dark dashboard section.
function DashVent({ side }) {
  const isLeft = side === "left";
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute top-1/2 hidden -translate-y-1/2 select-none 2xl:block",
        isLeft ? "left-0 -translate-x-[55%]" : "right-0 translate-x-[55%]",
      )}
    >
      <img
        src={dashVent}
        alt=""
        width={371}
        height={837}
        loading="lazy"
        decoding="async"
        className={cn(
          "h-[34rem] w-auto max-w-none rounded-[1.5rem] object-cover shadow-[0_0_0_4px_rgba(0,0,0,0.6),0_18px_42px_rgba(0,0,0,0.75)]",
          !isLeft && "-scale-x-100",
        )}
      />
    </div>
  );
}

export function DashVents() {
  return (
    <>
      <DashVent side="left" />
      <DashVent side="right" />
    </>
  );
}

// ---------- 3. Door / fender character line ----------
// An asymmetric S-curve shoulder line: a crisp 1.5px dark shut-line, each lip rolling into it, and a soft
// clearcoat highlight sweeping along the ridge (brightest off-centre so the two lips read as one rounded
// surface). The highlight drifts with scroll where the browser supports scroll-driven animation and motion is
// welcome. `flip` mirrors the sweep, for the line that closes a section.
const BODY_HEIGHT = 40;
const BODY_MID = BODY_HEIGHT / 2;

function bodyCurve(width) {
  const a = clamp(width * 0.006, 4, 9);
  const m = BODY_MID;
  return `M0 ${px(m + a)} C${px(width * 0.38)} ${px(m + a)} ${px(width * 0.5)} ${px(m - a)} ${width} ${px(m - a * 0.6)}`;
}

export function BodyLine({ flip = false, from, to, className }) {
  const ref = React.useRef(null);
  const width = useWidth(ref);
  const id = useSvgId("body");
  const curve = React.useMemo(() => bodyCurve(width), [width]);
  const sweep = (name, peak) => (
    <>
      <linearGradient id={`${id}-${name}-g`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#000" />
        <stop offset={px(peak - 0.17)} stopColor="#000" />
        <stop offset={peak} stopColor="#fff" />
        <stop offset={px(peak + 0.17)} stopColor="#000" />
        <stop offset="1" stopColor="#000" />
      </linearGradient>
      <mask id={`${id}-${name}`} maskUnits="userSpaceOnUse" x={-width} y="0" width={width * 3} height={BODY_HEIGHT}>
        <rect className="body-sweep" x={px(-width * 0.1)} y="0" width={px(width * 1.2)} height={BODY_HEIGHT} fill={`url(#${id}-${name}-g)`} />
      </mask>
    </>
  );
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn("divider divider-body", className)}
      data-flip={flip ? "" : undefined}
      style={{ "--h": `${BODY_HEIGHT}px`, "--fill-from": panel(from), "--fill-to": panel(to) }}
    >
      <DividerSvg width={width} height={BODY_HEIGHT}>
        <defs>
          {sweep("upper", 0.42)}
          {sweep("lower", 0.56)}
        </defs>
        <PanelFills curve={curve} width={width} height={BODY_HEIGHT} from={from} to={to} />
        <path className="body-roll" d={curve} transform="translate(0 -2.75)" />
        <path className="body-roll body-roll-lower" d={curve} transform="translate(0 2.5)" />
        <path className="body-gap" d={curve} />
        <path className="body-spec" d={curve} transform="translate(0 -2.5)" mask={`url(#${id}-upper)`} />
        <path className="body-spec body-spec-lower" d={curve} transform="translate(0 2.25)" mask={`url(#${id}-lower)`} />
      </DividerSvg>
    </div>
  );
}
