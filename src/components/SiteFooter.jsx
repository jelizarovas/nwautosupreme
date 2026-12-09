import { Link } from "../lib/router.jsx";
import { BUSINESS, MAILTO, SMS, TEL } from "../lib/contact.js";
import { ROUTES } from "../lib/routes.js";
import { Logo } from "./ui.jsx";

const SERVICES = ROUTES.filter(route => route.path.startsWith("/services/"));
const LINK = "w-fit text-ink-soft no-underline hover:text-foreground hover:underline";

export function SiteFooter() {
  return (
    <footer className="studio-dark">
      <div className="wrap grid gap-12 py-16 md:grid-cols-[1.3fr_1fr_1fr] lg:py-20">
        <div className="flex flex-col gap-5">
          <Logo className="h-20" />
          <nav aria-label="Contact" className="flex flex-col gap-3">
            <a href={TEL} className={LINK}>Call {BUSINESS.phone}</a>
            <a href={SMS} className={LINK}>Text a photo</a>
            <a href={MAILTO} className={LINK}>{BUSINESS.email}</a>
          </nav>
        </div>
        <nav aria-label="Services" className="flex flex-col gap-3">
          <h2 className="eyebrow m-0 mb-1">Services</h2>
          {SERVICES.map(route => <Link key={route.path} to={route.path} className={LINK}>{route.label}</Link>)}
        </nav>
        <nav aria-label="Footer" className="flex flex-col gap-3">
          <h2 className="eyebrow m-0 mb-1">Shop</h2>
          <Link to="/price-book" className={LINK}>Price book</Link>
          <Link to="/contact" className={LINK}>Contact {BUSINESS.owner}</Link>
        </nav>
      </div>
      <div className="wrap flex flex-wrap items-center justify-between gap-4 pb-10 text-sm text-muted-foreground">
        <span>© {new Date().getFullYear()} {BUSINESS.name}, Renton, WA</span>
        <span>Final price confirmed before work starts.</span>
      </div>
    </footer>
  );
}
