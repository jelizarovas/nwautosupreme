import * as React from "react";
import { RouterProvider, useDialogHistory, useRouter } from "./lib/router.jsx";
import { ThemeProvider } from "./lib/theme.jsx";
import { QuoteProvider, useQuote } from "./lib/quote.jsx";
import { canonicalUrl, findRoute, NOT_FOUND } from "./lib/routes.js";
import { breadcrumbData, structuredData } from "./lib/seo.js";
import { catalogue, categoryById } from "./lib/catalogue.js";
import { SiteHeader } from "./components/SiteHeader.jsx";
import { SiteFooter } from "./components/SiteFooter.jsx";
import { Home } from "./pages/Home.jsx";
import { PriceBook } from "./pages/PriceBook.jsx";
import { ServicePage } from "./pages/ServicePage.jsx";
import { Contact, NotFound } from "./pages/Contact.jsx";

const QuoteDialog = React.lazy(() => import("./components/QuoteDialog.jsx").then(module => ({ default: module.QuoteDialog })));

function LoadingQuote() {
  const { request, closeQuote } = useQuote();
  useDialogHistory(Boolean(request), closeQuote);
  return <span role="status" className="sr-only">Loading quote form</span>;
}

function QuoteHost() {
  const { request } = useQuote();
  const [activated, setActivated] = React.useState(false);
  React.useEffect(() => {
    if (request) setActivated(true);
  }, [request]);
  if (!activated && !request) return null;
  return (
    <React.Suspense fallback={<LoadingQuote />}>
      <QuoteDialog />
    </React.Suspense>
  );
}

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

function setPageUrl(url) {
  for (const [tag, key, name, attribute] of [
    ["link", "rel", "canonical", "href"],
    ["meta", "property", "og:url", "content"],
  ]) {
    const current = document.head.querySelector(`${tag}[${key}="${name}"]`);
    if (!url) { current?.remove(); continue; }
    const element = current || document.createElement(tag);
    element.setAttribute(key, name);
    element.setAttribute(attribute, url);
    if (!current) document.head.append(element);
  }
}

// Keeps <title>, description, canonical and Open Graph in step with the route.
function useHead(route, catalogue) {
  React.useEffect(() => {
    setPageUrl(canonicalUrl(route.path, __SITE_URL__));
    document.title = route.title;
    setMeta('meta[name="description"]', "content", route.description);
    setMeta('meta[property="og:title"]', "content", route.title);
    setMeta('meta[property="og:description"]', "content", route.description);
    const [graph, previousCrumbs] = document.head.querySelectorAll('script[type="application/ld+json"]');
    if (graph) graph.textContent = JSON.stringify(structuredData(catalogue, __SITE_URL__, route));
    const crumbs = breadcrumbData(route, __SITE_URL__);
    if (crumbs) {
      const script = previousCrumbs || document.createElement("script");
      script.type = "application/ld+json";
      script.textContent = JSON.stringify(crumbs);
      if (!previousCrumbs) document.head.append(script);
    } else previousCrumbs?.remove();
    let robots = document.head.querySelector('meta[name="robots"]');
    if (route.id === "not-found") {
      if (!robots) { robots = document.createElement("meta"); robots.name = "robots"; document.head.append(robots); }
      robots.content = "noindex";
    } else robots?.remove();
  }, [route, catalogue]);
}

function Shell() {
  const { path, search } = useRouter();
  const route = findRoute(path) || NOT_FOUND;
  const category = categoryById(route.id === "price-book" ? new URLSearchParams(search).get("category") : route.category);
  useHead(route, catalogue);
  const Page = route.category ? ServicePage : PAGES[route.id];
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <SiteHeader category={category} />
      <main id="main" tabIndex={-1}>
        <Page key={route.id} route={route} category={category} />
      </main>
      <SiteFooter category={category} />
      <QuoteHost />
    </>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <RouterProvider>
        <QuoteProvider catalogue={catalogue}>
          <Shell />
        </QuoteProvider>
      </RouterProvider>
    </ThemeProvider>
  );
}
