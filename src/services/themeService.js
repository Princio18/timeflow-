export const THEME_STORAGE_KEY = "timeflow-theme";

export function getStoredTheme() {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return stored === "light" || stored === "dark" ? stored : null;
  } catch {
    return null;
  }
}

export function applyTheme(theme) {
  const resolved = theme === "light" ? "light" : "dark";

  if (typeof document !== "undefined") {
    document.documentElement.setAttribute("data-theme", resolved);
  }

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, resolved);
  } catch {
    return resolved;
  }

  return resolved;
}
