// Client-side routing on the History API: one path in state, pushState on navigate,
// popstate for back / forward. No router package.
import * as React from "react";
import { UiRouterProvider } from "@jel/ui";
import { normalizePath, withBase } from "./routes.js";

const BASE = import.meta.env.BASE_URL || "/";
const RouterContext = React.createContext({ path: "/", hash: "", navigate: () => {} });
const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

const readPath = () => normalizePath(window.location.pathname, BASE);

export const hrefFor = to => {
  const [path, hash] = String(to).split("#");
  return withBase(normalizePath(path || "/"), BASE) + (hash ? "#" + hash : "");
};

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
  const [path, setPath] = React.useState(readPath);
  React.useEffect(() => {
    const onPop = () => setPath(readPath());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  // A hash on first load (a shared link to a section) scrolls once the page has rendered.
  React.useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (hash) requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView());
  }, []);
  const navigate = React.useCallback((to, { replace = false } = {}) => {
    const [rawPath, hash] = String(to).split("#");
    const next = rawPath ? normalizePath(rawPath) : readPath();
    const url = withBase(next, BASE) + (hash ? "#" + hash : "");
    const samePage = next === readPath();
    window.history[replace ? "replaceState" : "pushState"](null, "", url);
    setPath(next);
    requestAnimationFrame(() => (samePage && !hash ? window.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" }) : scrollToTarget(hash)));
  }, []);
  const value = React.useMemo(() => ({ path, navigate }), [path, navigate]);
  return (
    <RouterContext.Provider value={value}>
      <UiRouterProvider link={Link} usePathname={usePathname}>{children}</UiRouterProvider>
    </RouterContext.Provider>
  );
}

export const useRouter = () => React.useContext(RouterContext);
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
