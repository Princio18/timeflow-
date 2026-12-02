export const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
export const DISPLAY_DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const WEEKDAYS = [1, 2, 3, 4, 5];
const WEEKEND = [0, 6];

function sortedDays(days) {
  const values = Array.isArray(days)
    ? [...new Set(days.map(Number).filter((day) => Number.isInteger(day) && day >= 0 && day <= 6))]
    : [];
  return DISPLAY_DAY_ORDER.filter((day) => values.includes(day));
}

function sameSet(days, expected) {
  return days.length === expected.length && expected.every((day) => days.includes(day));
}

export function summarizeRepeatDays(days, t) {
  const selected = sortedDays(days);

  if (selected.length === 0) return t("alarms.repeatNever");
  if (selected.length === 7) return t("alarms.repeatEveryDay");
  if (sameSet(selected, WEEKDAYS)) return t("alarms.repeatWeekdays");
  if (sameSet(selected, WEEKEND)) return t("alarms.repeatWeekends");

  if (selected.length === 1) {
    const key = DAY_KEYS[selected[0]];
    return t(`alarms.repeatEvery.${key}`);
  }

  return selected.map((day) => t(`alarms.days.${DAY_KEYS[day]}`)).join(", ");
}

export function hasRepeat(days) {
  return sortedDays(days).length > 0;
}

export function normalizeRepeatDays(days) {
  return sortedDays(days);
}
