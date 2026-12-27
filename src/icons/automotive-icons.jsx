import * as React from 'react';

/**
 * NW Auto Supreme: a shared 24-unit, 1.75-stroke automotive icon family.
 * Use <Button icon={LeatherStitchIcon}> or <LeatherStitchIcon size={20} />.
 * Decorative by default. For informative standalone usage, pass
 * aria-hidden={false}, role="img", and an aria-label describing its meaning.
 */
function createIcon(name, geometry) {
  function Icon({ size = 24, className, children, ...props }) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
        className={className}
        {...props}
      >
        {children}
        {geometry}
      </svg>
    );
  }
  Icon.displayName = name;
  return Icon;
}

export const LeatherStitchIcon = createIcon('LeatherStitchIcon', <>
  <rect x="9" y="2.5" width="6" height="3.5" rx="1.25" />
  <path d="M8 6.5C6.5 7 6.5 9 6.5 11l-1 6h13l-1-6c0-2 0-4-1.5-4.5M5.5 17v2.5A1.5 1.5 0 0 0 7 21h10a1.5 1.5 0 0 0 1.5-1.5V17" />
  <path d="m12 8-3 3.5 3 3.5 3-3.5Z" />
</>);

export const HeatedSeatIcon = createIcon('HeatedSeatIcon', <>
  <path d="m4 5 2 10a3 3 0 0 0 3 2.5h10a2 2 0 0 1 0 4H9a6 6 0 0 1-6-5L2 10M9 21.5v-4" />
  <path d="M11 12c-2-2 2-4 0-6m4 6c-2-2 2-4 0-6m4 6c-2-2 2-4 0-6" />
</>);

export const WindowTintIcon = createIcon('WindowTintIcon', <>
  <path d="M3 17V8a2 2 0 0 1 2-2h8a4 4 0 0 1 3 1.5L21 14v3ZM3 20h18M7 14l4-5m1 5 3-3.5M17 3v1m4 3-1 .5" />
</>);

export const ShieldPpfIcon = createIcon('ShieldPpfIcon', <>
  <path d="m12 2.5 8 3v6c0 4.5-4 7.8-8 10-4-2.2-8-5.5-8-10v-6Z" />
  <path d="m8 14 1-6h6l1 3m-8 3h5m7-4-7 7v-4a3 3 0 0 1 3-3Z" />
</>);

export const WheelRimIcon = createIcon('WheelRimIcon', <>
  <circle cx="12" cy="12" r="9.5" />
  <circle cx="12" cy="12" r="2.5" />
  <path d="M12 5v4.5m6.7.3-4.3 1.4m1.7 6.5-2.6-3.7m-5.6 3.7 2.6-3.7m-5.2-4.2 4.3 1.4" />
</>);

export const ConvertibleTopIcon = createIcon('ConvertibleTopIcon', <>
  <path d="M3 15v-3h5l2 2h5l2-4 3 4 1 1v3h-2m-4 0H9m-4 0H3M4 7a12 12 0 0 1 13-3m0 0-1 3m1-3-3-1" />
  <circle cx="7" cy="18" r="2" /><circle cx="17" cy="18" r="2" />
</>);

export const CarAudioIcon = createIcon('CarAudioIcon', <>
  <rect x="2.5" y="5" width="19" height="14" rx="2" />
  <path d="M6 15V9h12v6M8 12h1l1-2 2 5 2-4 1 1h1M10 17h4" />
</>);

export const RemoteStartIcon = createIcon('RemoteStartIcon', <>
  <rect x="3.5" y="8" width="10" height="13" rx="3" />
  <path d="M8.5 11v3m-2-1.5a3 3 0 1 0 4 0M15 7a4 4 0 0 1 3 3m-3-7a8 8 0 0 1 7 7M7 5h3" />
</>);

export const AccessoriesIcon = createIcon('AccessoriesIcon', <>
  <path d="M14 3a5 5 0 0 0-6 6L3.5 13.5a3.5 3.5 0 0 0 5 5L13 14a5 5 0 0 0 6-6l-3 3-3-3ZM19 16v5m-2.5-2.5h5" />
</>);

export const WarrantyRibbonIcon = createIcon('WarrantyRibbonIcon', <>
  <path d="m7 15-2 6 4-1 3 2 2-6m3-1 2 6-4-1" />
  <path d="m12 2 2.5 1.5 3 .5.5 3L20 9.5 18 12l-.5 3-3 .5L12 17l-2.5-1.5-3-.5-.5-3L4 9.5l2-2.5.5-3 3-.5Z" />
  <path d="m9 9.5 2 2 4-4" />
</>);

export const SunUvIcon = createIcon('SunUvIcon', <>
  <path d="M7 14a5 5 0 1 1 9-4M11 2V1m-7 3 1 1M1 10h2m0 6 2-1M18 4l-1 1m4 5h-2" />
  <path d="m15 12 6 2v3c0 2.5-3 4-6 5-3-1-6-2.5-6-5v-3Zm-2.5 5 1.5 1.5 3.5-3" />
</>);

export const GaugeSparkIcon = createIcon('GaugeSparkIcon', <>
  <path d="M19.5 17.5a9 9 0 1 0-15 0ZM5 12h1m2-5 1 1m3-4v2m4 1-3 5M19 2v4m-2-2h4" />
  <circle cx="12" cy="13" r="1.5" />
</>);

export const PhoneIcon = createIcon('PhoneIcon', <path d="m8 3 2 5-3 2a14 14 0 0 0 7 7l2-3 5 2v3a2 2 0 0 1-2 2A18 18 0 0 1 3 5a2 2 0 0 1 2-2Z" />);
export const MessageIcon = createIcon('MessageIcon', <><path d="M6 4h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-8l-6 3v-4a3 3 0 0 1-1-2V7a3 3 0 0 1 3-3Z" /><path d="M7 9h10M7 13h6" /></>);
export const MailIcon = createIcon('MailIcon', <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>);
export const MapPinIcon = createIcon('MapPinIcon', <><path d="M19 9c0 5-7 12-7 12S5 14 5 9a7 7 0 1 1 14 0Z" /><circle cx="12" cy="9" r="2.5" /></>);
export const CalendarIcon = createIcon('CalendarIcon', <>
  <rect x="3" y="4.5" width="18" height="16.5" rx="3" />
  <path d="M7.5 2.5v4m9-4v4M3 9.5h18m-13 5 2.5 2.5 5-5" />
</>);
export const ArrowRightIcon = createIcon('ArrowRightIcon', <path d="M4 12h16m-6-6 6 6-6 6" />);
export const ChevronRightIcon = createIcon('ChevronRightIcon', <path d="m9 5 7 7-7 7" />);
export const CheckIcon = createIcon('CheckIcon', <path d="m5 12 4.5 4.5L19 7" />);
export const CloseIcon = createIcon('CloseIcon', <path d="m6 6 12 12M6 18 18 6" />);
export const MenuIcon = createIcon('MenuIcon', <path d="M4 6h16M4 12h16M4 18h16" />);
export const SunIcon = createIcon('SunIcon', <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></>);
export const MoonIcon = createIcon('MoonIcon', <path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z" />);
export const CopyIcon = createIcon('CopyIcon', <><rect x="8" y="8" width="13" height="13" rx="2" /><path d="M16 5V3H3v13h2" /></>);
export const SlidersIcon = createIcon('SlidersIcon', <><path d="M4 7h3m4 0h9M4 17h9m4 0h3" /><circle cx="9" cy="7" r="2" /><circle cx="15" cy="17" r="2" /></>);
export const ExpandIcon = createIcon('ExpandIcon', <path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6" />);
export const PlayIcon = createIcon('PlayIcon', <path d="m8 4 12 8-12 8Z" />);
export const PauseIcon = createIcon('PauseIcon', <><rect x="5" y="4" width="4" height="16" rx="1" /><rect x="15" y="4" width="4" height="16" rx="1" /></>);
