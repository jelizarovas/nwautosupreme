// Client-side routing on the History API: one path in state, pushState on navigate,
// popstate for back / forward. No router package.
import * as React from "react";
import { UiRouterProvider } from "@jel/ui";
import { findRoute, normalizePath, resolveRouteTarget, withBase } from "./routes.js";

const BASE = import.meta.env.BASE_URL || "/";
const RouterContext = React.createContext({ path: "/", search: "", navigate: () => {} });
const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

const readPath = () => normalizePath(window.location.pathname, BASE);
const readLocation = () => ({ path: readPath(), search: window.location.search });

export const hrefFor = to => withBase(to || "/", BASE);

function scrollToTarget(hash) {
  const target = hash ? document.getElementById(hash) : null;
  if (target) {
    target.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
    return;
  }
  window.scrollTo({ top: 0, behavior: "instant" });
  // Move focus to the new page so keyboard and screen reader users start at its top.
  document.getElementById("main")?.focus({ preventScroll: true });
}

export function RouterProvider({ children }) {
  const [{ path, search }, setLocation] = React.useState(readLocation);
  const dialog = React.useRef(null);
  // Keep a single, URL-neutral step while a picker, viewer or quote is open.
  // A picker handing off to a quote reuses the step in the same React commit.
  const registerDialog = React.useCallback(dismiss => {
    dialog.current = dismiss;
    if (!history.state?.nwasDialog) history.pushState({ nwasDialog: true }, "");
    return () => {
      if (dialog.current !== dismiss) return;
      dialog.current = null;
      queueMicrotask(() => {
        if (!dialog.current && history.state?.nwasDialog) history.back();
      });
    };
  }, []);
  React.useEffect(() => {
    const onPop = () => {
      if (dialog.current) {
        // A request in flight cannot be dismissed until delivery resolves.
        if (dialog.current() === false) history.pushState({ nwasDialog: true }, "");
        else dialog.current = null;
      }
      setLocation(readLocation());
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  // A hash on first load (a shared link to a section) scrolls once the page has rendered.
  React.useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (hash) requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView());
  }, []);
  const navigate = React.useCallback((to, { replace = false } = {}) => {
    const { url, hash, samePage } = resolveRouteTarget(to, {
      base: BASE,
      currentPath: readPath(),
      currentSearch: window.location.search,
    });
    // A link from a dialog replaces its temporary step so Back returns to the opener.
    window.history[replace || history.state?.nwasDialog ? "replaceState" : "pushState"](null, "", url);
    setLocation(readLocation());
    requestAnimationFrame(() => (samePage && !hash ? window.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" }) : scrollToTarget(hash)));
  }, []);
  // Filters should be shareable and participate in history without moving focus or scrolling.
  const setSearch = React.useCallback(search => {
    const url = new URL(window.location.href);
    const current = readPath();
    if (findRoute(current)) url.pathname = withBase(current, BASE);
    url.search = String(search ?? "");
    if (url.href === window.location.href) return;
    window.history.pushState(null, "", url);
    setLocation(readLocation());
  }, []);
  const value = React.useMemo(() => ({ path, search, setSearch, navigate, registerDialog }), [path, search, setSearch, navigate, registerDialog]);
  return (
    <RouterContext.Provider value={value}>
      <UiRouterProvider link={Link} usePathname={usePathname}>{children}</UiRouterProvider>
    </RouterContext.Provider>
  );
}

export const useRouter = () => React.useContext(RouterContext);
export function useDialogHistory(open, dismiss) {
  const { registerDialog } = useRouter();
  const onBack = React.useEffectEvent(dismiss);
  React.useLayoutEffect(() => {
    if (open) return registerDialog(() => onBack());
  }, [open, registerDialog]);
}
function usePathname() { return React.useContext(RouterContext).path; }

// An anchor that routes in place. Modified clicks, new tabs and external links behave as links.
export const Link = React.forwardRef(function Link({ to, href, onClick, params: _params, search: _search, exact: _exact, ...rest }, ref) {
  const { navigate } = useRouter();
  const target = to ?? href ?? "/";
  const external = /^(https?:|mailto:|tel:|sms:)/.test(target);
  return (
    <a
      ref={ref}
      href={external ? target : hrefFor(target)}
      onClick={event => {
        onClick?.(event);
        if (external || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || rest.target) return;
        event.preventDefault();
        navigate(target);
      }}
      {...rest}
    />
  );
});
