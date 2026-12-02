export const DAY_START_HOUR = 7;
export const NIGHT_START_HOUR = 18;

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export function getScheduledTheme(date = new Date()) {
  const hour = date.getUTCHours();
  return hour >= DAY_START_HOUR && hour < NIGHT_START_HOUR ? "light" : "dark";
}

export function getNextThemeBoundary(date = new Date()) {
  const now = date.getTime();
  const dayStart = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const candidates = [
    dayStart + DAY_START_HOUR * HOUR_MS,
    dayStart + NIGHT_START_HOUR * HOUR_MS,
    dayStart + DAY_MS + DAY_START_HOUR * HOUR_MS,
  ];

  return new Date(candidates.find((candidate) => candidate > now) ?? candidates[2]);
}

export function isThemeOverrideActive(settings, date = new Date()) {
  const override = settings?.themeOverride;
  const until = Number(settings?.themeOverrideUntil);

  return (
    (override === "light" || override === "dark") &&
    Number.isFinite(until) &&
    until > date.getTime()
  );
}

export function resolveTheme(settings, date = new Date()) {
  return isThemeOverrideActive(settings, date)
    ? settings.themeOverride
    : getScheduledTheme(date);
}
