import * as React from "react";
import { Button } from "@jel/ui";
import { OverlaySheet } from "@jel/ui/overlays/overlays.jsx";
import { Link, useDialogHistory, useRouter } from "../lib/router.jsx";
import { useTheme } from "../lib/theme.jsx";
import { useQuote, useServiceRequest } from "../lib/quote.jsx";
import { BUSINESS, TEL } from "../lib/contact.js";
import { NAV_ROUTES, ROUTES } from "../lib/routes.js";
import { Logo } from "./ui.jsx";
import {
  CarAudioIcon, ConvertibleTopIcon, GaugeSparkIcon, LeatherStitchIcon, MenuIcon, MessageIcon, MoonIcon, PhoneIcon,
  ShieldPpfIcon, SlidersIcon, SunIcon, WindowTintIcon, MapPinIcon,
} from "../icons/automotive-icons.jsx";

const ICONS = {
  "/price-book": SlidersIcon,
  "/services/leather-seats": LeatherStitchIcon,
  "/services/window-tint": WindowTintIcon,
  "/services/paint-protection": ShieldPpfIcon,
  "/services/electronics": CarAudioIcon,
  "/services/convertible-tops": ConvertibleTopIcon,
  "/contact": MapPinIcon,
};
const SHORT = { "/services/leather-seats": "Leather", "/services/window-tint": "Tint", "/services/paint-protection": "Paint protection" };
const NAV = NAV_ROUTES.map(path => ROUTES.find(route => route.path === path));
const DRAWER = ROUTES.filter(route => route.path !== "/");

export function ThemeToggle({ inMenu = false }) {
  const { mode, toggle } = useTheme();
  const dark = mode === "dark";
  return <Button row={inMenu} showLabel={inMenu} className={inMenu ? "sm:hidden" : "hidden sm:inline-flex"} icon={dark ? SunIcon : MoonIcon} label={dark ? "Switch to light theme" : "Switch to dark theme"} onPress={toggle} hitArea="touch" />;
}

function useOverHero(path) {
  const [over, setOver] = React.useState(path === "/");
  React.useEffect(() => {
    const hero = document.getElementById("hero");
    if (!hero || !("IntersectionObserver" in window)) { setOver(false); return; }
    const observer = new IntersectionObserver(([entry]) => setOver(entry.isIntersecting), { rootMargin: "-96px 0px 0px" });
    observer.observe(hero);
    return () => observer.disconnect();
  }, [path]);
  return over;
}

export function SiteHeader({ category }) {
  const { path } = useRouter();
  const { mode } = useTheme();
  const { openQuote, lines, inquiryLines } = useQuote();
  const itemCount = lines.length + inquiryLines.length;
  const { photoLink } = useServiceRequest(category);
  const [menuOpen, setMenuOpen] = React.useState(false);
  useDialogHistory(menuOpen, () => setMenuOpen(false));
  const overHero = useOverHero(path);
  React.useEffect(() => setMenuOpen(false), [path]);

  return (
    <header className={`site-header${overHero ? " studio-dark" : ""}`} data-over-hero={overHero ? "" : undefined}>
      <div className="wrap">
        <div className="site-nav flex items-center justify-between gap-1">
          <Link to="/" aria-label="NW Auto Supreme home" className="flex min-w-0 items-center">
            <Logo eager reversed={overHero || mode === "dark"} className="h-[56px] min-w-0 sm:h-[68px]" />
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-1 justify-self-center xl:flex">
            <Button as={Link} to="/#preview-links" label="Previews" emphasis="quiet" showLabel size="sm" className="rounded-full" />
            {NAV.map(route => {
              const current = path === route.path;
              return (
                <Button
                  key={route.path}
                  as={Link}
                  to={route.path}
                  label={SHORT[route.path] || route.label}
                  showLabel
                  size="sm"
                  emphasis={current ? "soft" : "quiet"}
                  aria-current={current ? "page" : undefined}
                  className="rounded-full"
                />
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <button type="button" className="estimate-link" aria-haspopup="dialog" onClick={() => openQuote()}>
              <span className="estimate-label">My estimate</span>
              <SlidersIcon size={20} aria-hidden="true" className="estimate-icon" />
              {itemCount > 0 && <span className="estimate-count">{itemCount}</span>}
            </button>
            <a href={TEL} aria-label={`Call ${BUSINESS.phone}`} className="inline-flex size-11 items-center justify-center gap-2 rounded-full border border-foreground/40 text-sm font-semibold text-foreground no-underline hover:bg-foreground/10 md:w-auto md:px-4">
              <PhoneIcon size={19} aria-hidden="true" />
              <span className="hidden md:inline">{BUSINESS.phone}</span>
            </a>
            <OverlaySheet
              side="right"
              open={menuOpen}
              onOpenChange={setMenuOpen}
              title="Menu"
              toolbar
              trigger={<Button icon={MenuIcon} label="Open menu" className="xl:hidden" hitArea="touch" />}
              contentProps={{ style: { "--ov-sheet-width": "22rem" } }}
            >
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold"><MapPinIcon size={17} />{BUSINESS.city}, {BUSINESS.region} · {BUSINESS.visitPolicy}</p>
              <nav aria-label="Mobile" className="flex flex-col gap-1">
                <Button as={Link} to="/#preview-links" label="Preview upgrades" icon={GaugeSparkIcon}
                  row showLabel onClick={() => setMenuOpen(false)} className="rounded-full" />
                {DRAWER.map(route => (
                  <Button
                    key={route.path}
                    as={Link}
                    to={route.path}
                    row
                    icon={ICONS[route.path]}
                    label={route.label}
                    showLabel
                    size="md"
                    emphasis={path === route.path ? "soft" : "quiet"}
                    aria-current={path === route.path ? "page" : undefined}
                    className="rounded-full"
                    onClick={() => setMenuOpen(false)}
                  />
                ))}
              </nav>
              <div className="mt-6 flex flex-col gap-2">
                <ThemeToggle inMenu />
                <Button label="My estimate" emphasis="solid" size="lg" className="rounded-full" onPress={() => { setMenuOpen(false); openQuote(); }} />
                <Button as="a" href={TEL} icon={PhoneIcon} label={`Call ${BUSINESS.phone}`} emphasis="soft" tone="neutral" size="lg" className="rounded-full" />
                <Button as="a" href={photoLink} icon={MessageIcon} label="Text a photo" emphasis="quiet" showLabel size="lg" className="rounded-full" />
              </div>
            </OverlaySheet>
          </div>
        </div>
      </div>
    </header>
  );
}
