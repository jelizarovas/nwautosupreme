import * as React from "react";
import { Button } from "@jel/ui";
import { OverlaySheet } from "@jel/ui/overlays/overlays.jsx";
import { Link, useRouter } from "../lib/router.jsx";
import { useTheme } from "../lib/theme.jsx";
import { useQuote } from "../lib/quote.jsx";
import { BUSINESS, SMS, TEL } from "../lib/contact.js";
import { NAV_ROUTES, ROUTES } from "../lib/routes.js";
import { Logo } from "./ui.jsx";
import {
  CarAudioIcon, ConvertibleTopIcon, LeatherStitchIcon, MenuIcon, MessageIcon, MoonIcon, PhoneIcon,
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
const SHORT = { "/services/leather-seats": "Leather", "/services/window-tint": "Tint", "/services/paint-protection": "XPEL" };
const NAV = NAV_ROUTES.map(path => ROUTES.find(route => route.path === path));
const DRAWER = ROUTES.filter(route => route.path !== "/");

export function ThemeToggle() {
  const { mode, toggle } = useTheme();
  const dark = mode === "dark";
  return <Button icon={dark ? SunIcon : MoonIcon} label={dark ? "Switch to light theme" : "Switch to dark theme"} onPress={toggle} hitArea="touch" />;
}

function useOverHero(path) {
  const [over, setOver] = React.useState(path === "/");
  React.useEffect(() => {
    if (path !== "/") { setOver(false); return; }
    let frame = 0;
    const update = () => {
      frame = 0;
      const hero = document.getElementById("hero");
      setOver(Boolean(hero) && window.scrollY < hero.offsetHeight - 96);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(frame); };
  }, [path]);
  return over;
}

export function SiteHeader() {
  const { path } = useRouter();
  const { openQuote } = useQuote();
  const [menuOpen, setMenuOpen] = React.useState(false);
  const overHero = useOverHero(path);
  React.useEffect(() => setMenuOpen(false), [path]);

  return (
    <header className="site-header" data-over-hero={overHero ? "" : undefined}>
      <div className="wrap">
        <div className="nav-pill mx-0 flex h-16 items-center justify-between gap-2 rounded-full px-3 sm:-mx-10 sm:h-20 sm:px-10 xl:grid xl:grid-cols-[1fr_auto_1fr]">
          <Link to="/" aria-label="NW Auto Supreme home" className="flex h-12 shrink-0 items-center justify-self-start sm:h-16">
            <Logo compact className="h-12 sm:h-16" eager />
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-1 justify-self-center xl:flex">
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

          <div className="flex items-center gap-2 justify-self-end">
            <ThemeToggle />
            <Button as="a" href={TEL} icon={PhoneIcon} label={BUSINESS.phone} emphasis="soft" tone="neutral" size="sm" className="hidden rounded-full md:inline-flex" />
            <Button label="Get a quote" emphasis={overHero ? "soft" : "solid"} tone="primary" size="sm" className="hidden rounded-full sm:inline-flex" onPress={() => openQuote()} />
            <OverlaySheet
              side="right"
              open={menuOpen}
              onOpenChange={setMenuOpen}
              title="Menu"
              toolbar
              trigger={<Button icon={MenuIcon} label="Open menu" className="xl:hidden" hitArea="touch" />}
              contentProps={{ style: { "--ov-sheet-width": "22rem" } }}
            >
              <nav aria-label="Mobile" className="flex flex-col gap-1">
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
                <Button label="Get a quote" emphasis="solid" size="lg" className="rounded-full" onPress={() => { setMenuOpen(false); openQuote(); }} />
                <Button as="a" href={TEL} icon={PhoneIcon} label={`Call ${BUSINESS.phone}`} emphasis="soft" tone="neutral" size="lg" className="rounded-full" />
                <Button as="a" href={SMS} icon={MessageIcon} label="Text a photo" emphasis="quiet" showLabel size="lg" className="rounded-full" />
              </div>
            </OverlaySheet>
          </div>
        </div>
      </div>
    </header>
  );
}
