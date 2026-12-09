import * as React from "react";
import { nextThemeState, resolveTheme, THEME_KEY } from "./theme-state.js";

const ThemeContext = React.createContext({ mode: "light", toggle: () => {} });
const media = () => window.matchMedia("(prefers-color-scheme: dark)");
const systemTheme = () => (media().matches ? "dark" : "light");
const readStored = () => { try { return localStorage.getItem(THEME_KEY); } catch { return null; } };

function apply(mode) {
  const root = document.documentElement;
  root.classList.toggle("dark", mode === "dark");
  root.classList.toggle("light", mode === "light");
}

export function ThemeProvider({ children }) {
  const [mode, setMode] = React.useState(() => resolveTheme(readStored(), systemTheme()));
  React.useLayoutEffect(() => apply(mode), [mode]);
  React.useEffect(() => {
    const mq = media();
    const onSystem = () => setMode(resolveTheme(readStored(), systemTheme()));
    const onStorage = event => { if (event.key === THEME_KEY) setMode(resolveTheme(event.newValue, systemTheme())); };
    mq.addEventListener("change", onSystem);
    window.addEventListener("storage", onStorage);
    return () => { mq.removeEventListener("change", onSystem); window.removeEventListener("storage", onStorage); };
  }, []);
  const toggle = React.useCallback(() => {
    setMode(rendered => {
      const { mode: next, store } = nextThemeState(rendered, systemTheme());
      try { store ? localStorage.setItem(THEME_KEY, store) : localStorage.removeItem(THEME_KEY); } catch { /* private mode */ }
      return next;
    });
  }, []);
  const value = React.useMemo(() => ({ mode, toggle }), [mode, toggle]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => React.useContext(ThemeContext);
