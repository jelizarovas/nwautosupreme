import * as React from "react";
import { useNearViewport } from "../lib/use-near-viewport.js";
import overhead from "../assets/studio/ppf-overhead.webp";

const hood = "M165 336Q165 268 176 215Q199 185 215 176Q340 167 413 167Q451 167 470 178C424 199 412 258 412 336C412 414 424 473 470 494Q451 505 413 505Q340 505 215 496Q199 487 176 457Q165 404 165 336Z";
const fender = "M215 176Q225 168 255 155Q230 142 194 170Q209 147 249 137L475 137L481 167L470 178Q451 167 413 167Q340 167 215 176Z";

export function CoverageMap({ coverage }) {
  const uid = React.useId();
  const map = React.useRef(null);
  const loadPhoto = useNearViewport(map);
  const partial = coverage.id === "partial";
  return (
    <figure className="ppf-map" ref={map}>
      <div className="ppf-vehicle" role="img" aria-label={`${coverage.label}: ${coverage.covers}`}>
        {loadPhoto && <img src={overhead} width={1152} height={576} alt="" loading="lazy" decoding="async" />}
        <svg viewBox="96 48 1152 576" aria-hidden="true" strokeLinejoin="round">
          <defs>
            <linearGradient id={`${uid}-film`} x2="0" y2="1">
              <stop stopColor="#1286fc" stopOpacity=".73" />
              <stop offset=".38" stopColor="#249bff" stopOpacity=".52" />
              <stop offset="1" stopColor="#005ee9" stopOpacity=".72" />
            </linearGradient>
            <clipPath id={`${uid}-half`}>
              <path d="M110 110H312Q285 336 312 562H110Z" />
            </clipPath>
          </defs>
          <g fill={`url(#${uid}-film)`} stroke="#94d7ff" strokeWidth="2">
            <g clipPath={partial ? `url(#${uid}-half)` : undefined}>
              <path d={hood} />
              <path d={fender} />
              <path d={fender} transform="translate(0 672) scale(1 -1)" />
            </g>
            {partial && ["translate(0 0)", "translate(0 672) scale(1 -1)"].map(transform => (
              <g key={transform} transform={transform}>
                <path d="M523 151Q541 116 571 119L554 161Q523 165 523 151Z" />
                <ellipse cx="670" cy="145" rx="28" ry="5" />
                <ellipse cx="896" cy="150" rx="28" ry="5" />
                <path d="M712 135Q720 146 726 164M926 136Q944 145 948 165" fill="none" stroke="#168aff" strokeWidth="7" />
              </g>
            ))}
          </g>
        </svg>
      </div>
      <figcaption>Clear film shown in blue</figcaption>
    </figure>
  );
}
