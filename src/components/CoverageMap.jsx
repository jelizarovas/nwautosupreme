import * as React from "react";

const body = "M48 271Q48 171 74 117C96 74 158 64 229 63L358 67Q542 76 749 65C864 58 962 62 1000 92Q1032 120 1032 271";
const hood = "M99 271L102 184Q103 146 143 131Q248 97 388 102Q350 175 350 271";
const fender = "M125 91Q163 67 229 66L375 71 403 98 389 102Q248 97 143 131L128 138Q155 109 125 91Z";
const mirror = "M437 51Q434 25 455 14Q473 7 483 14L480 53Q466 64 437 51Z";

export function CoverageMap({ coverage }) {
  const uid = React.useId();
  const paint = name => `url(#${uid}-${name})`;
  const partial = coverage.id === "partial";
  return (
    <figure className="ppf-map">
      <svg viewBox="0 0 1080 540" role="img" aria-label={`${coverage.label}: ${coverage.covers}`}>
        <defs>
          <linearGradient id={`${uid}-silver`} x2="0" y2="1">
            <stop stopColor="#818e9c" />
            <stop offset=".05" stopColor="#d3d9e1" />
            <stop offset=".12" stopColor="#f8fafc" />
            <stop offset=".19" stopColor="#bec6d1" />
            <stop offset=".43" stopColor="#f7f8fc" />
            <stop offset="1" stopColor="#d9dfe7" />
          </linearGradient>
          <linearGradient id={`${uid}-glass`} x2="0.25" y2="1">
            <stop stopColor="#111621" />
            <stop offset=".38" stopColor="#364355" />
            <stop offset=".53" stopColor="#526173" />
            <stop offset=".54" stopColor="#3a495b" />
            <stop offset="1" stopColor="#1a2230" />
          </linearGradient>
          <linearGradient id={`${uid}-film`} x2="0.3" y2="1">
            <stop stopColor="#159eff" />
            <stop offset="1" stopColor="#1049d6" />
          </linearGradient>
          <clipPath id={`${uid}-partial`}>
            <path d="M0 0H265Q235 135 235 272H0Z" />
          </clipPath>
          <g id={`${uid}-side`} strokeLinejoin="round">
            <path d={body} fill={paint("silver")} stroke="#566477" strokeWidth="3" />
            <path d="M66 271Q63 193 87 132L99 148 92 271M1018 271Q1018 149 990 93L1002 99Q1024 154 1025 271" fill="#8795a8" />
            <path d="M57 271L59 196 75 177 83 271Z" fill="#121a29" />
            <path d="M64 261L66 201M70 266L72 193" stroke="#566477" strokeWidth="3" />
            <path d="M79 165Q79 101 123 91L148 95Q139 133 92 174Z" fill={paint("glass")} stroke="#151e2b" strokeWidth="4" />
            <path d="M85 152Q90 108 127 100M94 159L100 137 123 117" fill="none" stroke="#edfbff" strokeWidth="6" />
            <path d={hood} fill={paint("silver")} stroke="#677485" strokeWidth="2" />
            <path d={fender} fill={paint("silver")} stroke="#677485" strokeWidth="2" />
            <path d="M105 191Q207 124 360 120L306 137Q173 151 105 191" fill="#fff" />
            <path d="M105 191Q179 149 306 137L365 128Q244 149 105 191" fill="#a7b1c0" />
            <path d="M399 104Q528 125 750 112L872 93Q952 79 987 118L998 270H350Q350 173 389 102Z" fill={paint("silver")} />
            <path d="M350 271Q350 167 388 102Q474 118 535 131Q506 210 506 271" fill={paint("glass")} stroke="#141d29" strokeWidth="5" />
            <path d="M363 271Q365 165 393 114L409 119Q380 191 380 271" fill="#111826" opacity=".68" />
            <path d="M393 102L529 119Q661 126 764 107L892 83Q760 72 521 80L413 84Z" fill={paint("glass")} stroke="#1a2330" strokeWidth="4" />
            <path d="M530 80L543 120M638 77L644 121M790 77L771 106" stroke="#121a25" strokeWidth="14" />
            <path d="M524 271Q527 193 539 145Q648 152 739 139L750 271" fill={paint("glass")} stroke="#171f2b" strokeWidth="5" />
            <path d="M653 147L657 271" stroke="#141c27" strokeWidth="7" />
            <path d="M776 271Q776 195 765 128L897 99Q919 169 919 271" fill={paint("glass")} stroke="#121a25" strokeWidth="5" />
            <path d="M921 93L968 115Q983 184 978 271M392 70L413 84M624 72L627 81M817 63L816 78" stroke="#596778" strokeWidth="2.5" fill="none" />
            <path d="M955 80Q994 87 1000 121L1012 182 991 166 979 112Z" stroke="#481b29" strokeWidth="4" fill="#c62538" />
            <path d="M966 89Q991 97 994 129L1002 158" fill="none" stroke="#ff817d" strokeWidth="4" />
            <path d="M439 80L442 42 467 51 452 80Z" fill="#242f3f" />
            <path d={mirror} fill={paint("silver")} stroke="#202938" strokeWidth="4" />
            <g fill={paint("film")} fillOpacity=".72" stroke="#0652ca" strokeWidth="2.5" clipPath={partial ? paint("partial") : undefined}>
              <path d={hood} />
              <path d={fender} />
            </g>
            {partial && (
              <>
                <path d="M235 271Q235 170 251 67" stroke="#fff" strokeWidth="4" strokeDasharray="10 6" fill="none" />
                <path d={mirror} fill={paint("film")} fillOpacity=".85" />
                <path d="M624 71L628 85M816 64L816 80" stroke="#0064ff" strokeWidth="8" />
              </>
            )}
            {[583, 779].map((offset, index) => (
              <g key={offset} transform={`translate(${offset} ${index ? 69 : 76})`}>
                <ellipse rx="23" ry="9" fill={partial ? "#0064ff" : "#8e9aa8"} />
                <path d="M-16 0H16" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
              </g>
            ))}
          </g>
        </defs>
        <use href={`#${uid}-side`} />
        <use href={`#${uid}-side`} transform="translate(0 540) scale(1 -1)" />
      </svg>
      <figcaption>Clear film shown in blue</figcaption>
    </figure>
  );
}
