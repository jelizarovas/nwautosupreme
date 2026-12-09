import * as React from "react";
import { RouterProvider, useRouter } from "./lib/router.jsx";
import { ThemeProvider } from "./lib/theme.jsx";
import { QuoteProvider } from "./lib/quote.jsx";
import { canonicalUrl, findRoute, NOT_FOUND } from "./lib/routes.js";
import { SiteHeader } from "./components/SiteHeader.jsx";
import { SiteFooter } from "./components/SiteFooter.jsx";
import { QuoteDialog } from "./components/QuoteDialog.jsx";
import { Home } from "./pages/Home.jsx";
import { PriceBook } from "./pages/PriceBook.jsx";
import { ServicePage } from "./pages/ServicePage.jsx";
import { Contact, NotFound } from "./pages/Contact.jsx";

const PAGES = {
  home: Home,
  "price-book": PriceBook,
  contact: Contact,
  "not-found": NotFound,
};

function setMeta(selector, attribute, value) {
  const element = document.head.querySelector(selector);
  if (element) element.setAttribute(attribute, value);
}

// Keeps <title>, description, canonical and Open Graph in step with the route.
function useHead(route) {
  React.useEffect(() => {
    const url = canonicalUrl(route.path || "/", __SITE_URL__);
    document.title = route.title;
    setMeta('meta[name="description"]', "content", route.description);
    setMeta('meta[property="og:title"]', "content", route.title);
    setMeta('meta[property="og:description"]', "content", route.description);
    setMeta('meta[property="og:url"]', "content", url);
    setMeta('link[rel="canonical"]', "href", url);
    let robots = document.head.querySelector('meta[name="robots"]');
    if (route.id === "not-found") {
      if (!robots) { robots = document.createElement("meta"); robots.name = "robots"; document.head.append(robots); }
      robots.content = "noindex";
    } else robots?.remove();
  }, [route]);
}

function Shell() {
  const { path } = useRouter();
  const route = findRoute(path) || NOT_FOUND;
  useHead(route);
  const Page = route.category ? ServicePage : PAGES[route.id];
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <SiteHeader />
      <main id="main" tabIndex={-1}>
        <Page key={route.id} route={route} />
      </main>
      <SiteFooter />
      <QuoteDialog />
    </>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <RouterProvider>
        <QuoteProvider>
          <Shell />
        </QuoteProvider>
      </RouterProvider>
    </ThemeProvider>
  );
}
