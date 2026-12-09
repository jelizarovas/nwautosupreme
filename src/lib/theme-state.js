// Two-state theme override: the toggle always shows the opposite of what is rendered.
// Choosing the scheme the system already uses clears the override instead of pinning it,
// so the site follows the OS again.
export const THEME_KEY = "nw-theme";

export function nextThemeState(rendered, system) {
  const target = rendered === "dark" ? "light" : "dark";
  return { mode: target, store: target === system ? null : target };
}

export function resolveTheme(stored, system) {
  return stored === "dark" || stored === "light" ? stored : system;
}
