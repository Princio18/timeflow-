export const DEFAULT_SETTINGS = Object.freeze({
  theme: "dark",
  themeOverride: null,
  themeOverrideUntil: 0,
  timeFormat: "fr",
  language: "fr",
  showSeconds: true,
  defaultVolume: 80,
  notificationsEnabled: false,
});

function clampNumber(value, fallback, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, Math.round(number)));
}

export function normalizeTheme(value) {
  return value === "light" ? "light" : "dark";
}

export function normalizeFormat(value) {
  return value === "en" ? "en" : "fr";
}

export function normalizeLanguage(value) {
  return value === "en" ? "en" : "fr";
}

export function mergeSettings(raw) {
  const value = raw && typeof raw === "object" ? raw : {};

  return {
    theme: normalizeTheme(value.theme ?? DEFAULT_SETTINGS.theme),
    themeOverride:
      value.themeOverride === "light" || value.themeOverride === "dark"
        ? value.themeOverride
        : null,
    themeOverrideUntil: Number.isFinite(Number(value.themeOverrideUntil))
      ? Number(value.themeOverrideUntil)
      : 0,
    timeFormat: normalizeFormat(value.timeFormat ?? DEFAULT_SETTINGS.timeFormat),
    language: normalizeLanguage(value.language ?? DEFAULT_SETTINGS.language),
    showSeconds: value.showSeconds !== false,
    defaultVolume: clampNumber(
      value.defaultVolume ?? DEFAULT_SETTINGS.defaultVolume,
      DEFAULT_SETTINGS.defaultVolume,
      0,
      100,
    ),
    notificationsEnabled: value.notificationsEnabled === true,
  };
}
