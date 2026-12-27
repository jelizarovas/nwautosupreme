import { Link } from "../lib/router.jsx";
import { APPOINTMENT_SMS, BUSINESS, MAILTO, TEL } from "../lib/contact.js";
import { useServiceRequest } from "../lib/quote.jsx";
import { MapPinIcon } from "../icons/automotive-icons.jsx";
import { ROUTES } from "../lib/routes.js";
import { Logo } from "./ui.jsx";

const SERVICES = ROUTES.filter(route => route.path.startsWith("/services/"));
const LINK = "inline-flex min-h-11 w-fit items-center text-ink-soft no-underline hover:text-foreground hover:underline";

export function SiteFooter({ category }) {
  const { photoLink } = useServiceRequest(category);
  return (
    <footer className="studio-dark">
      <div className="wrap grid grid-cols-[1fr_auto] gap-x-4 gap-y-8 border-t border-white/15 py-10 text-sm md:grid-cols-[1.3fr_1fr_1fr] md:py-14 md:text-base">
        <div className="col-span-full flex flex-col gap-3 md:col-span-1">
          <Link to="/" className="w-fit" aria-label="NW Auto Supreme home"><Logo compact className="h-16" /></Link>
          <p className="flex items-center gap-2 font-semibold"><MapPinIcon size={18} />{BUSINESS.city}, {BUSINESS.region} · {BUSINESS.visitPolicy}</p>
          <a className="inline-flex min-h-11 w-fit items-center font-semibold text-accent-ink hover:underline" href={APPOINTMENT_SMS}>Text to schedule an appointment</a>
          <nav aria-label="Contact" className="flex flex-col">
            <div className="flex items-center gap-3">
              <a href={TEL} className={LINK}>{BUSINESS.phone}</a>
              <a href={photoLink} className="inline-flex min-h-11 items-center font-semibold text-accent-ink hover:underline">Text Carlos</a>
            </div>
            <a href={MAILTO} className={LINK}>{BUSINESS.email}</a>
          </nav>
        </div>
        <nav aria-label="Services" className="flex flex-col">
          <h2 className="eyebrow m-0 mb-1">Services</h2>
          {SERVICES.map(route => <Link key={route.path} to={route.path} className={LINK}>{route.label}</Link>)}
        </nav>
        <nav aria-label="Footer" className="flex flex-col">
          <h2 className="eyebrow m-0 mb-1">Shop</h2>
          <Link to="/price-book" className={LINK}>Price book</Link>
          <Link to="/#featured-title" className={LINK}>Selected work</Link>
          <Link to="/contact" className={LINK}>Contact</Link>
        </nav>
      </div>
      <div className="wrap flex flex-wrap items-center justify-between gap-4 pb-10 text-sm text-muted-foreground">
        <span>© {new Date().getFullYear()} {BUSINESS.name}</span>
        <a href="#main" className={LINK}>Back to top ↑</a>
      </div>
    </footer>
  );
}
