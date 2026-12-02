const LOCALE_BY_FORMAT = { fr: "fr-FR", en: "en-US" };
const HOUR_CYCLE_BY_FORMAT = { fr: "h23", en: "h12" };
const WEEK_START_BY_FORMAT = { fr: 1, en: 0 };

let currentFormat = "fr";
const listeners = new Set();
const formatterCache = new Map();

function normalizeSpaces(value) {
  return value.replace(/\u202f|\u00a0/g, " ");
}

function toDate(value) {
  return value instanceof Date ? value : new Date(value);
}

export function getTimeFormat() {
  return currentFormat;
}

export function getLocale() {
  return LOCALE_BY_FORMAT[currentFormat];
}

export function getWeekStartsOn() {
  return WEEK_START_BY_FORMAT[currentFormat];
}

export function is12Hour() {
  return currentFormat === "en";
}

export function setTimeFormat(format) {
  const next = format === "en" ? "en" : "fr";
  if (next === currentFormat) return;
  currentFormat = next;
  listeners.forEach((listener) => listener());
}

export function subscribeTimeFormat(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getTimeFormatter({ timeZone, withSeconds }) {
  const key = [currentFormat, timeZone || "local", withSeconds ? "seconds" : "minutes"].join("|");
  let formatter = formatterCache.get(key);

  if (!formatter) {
    const options = {
      hour: currentFormat === "fr" ? "2-digit" : "numeric",
      minute: "2-digit",
      hourCycle: HOUR_CYCLE_BY_FORMAT[currentFormat],
    };
    if (withSeconds) options.second = "2-digit";
    if (timeZone) options.timeZone = timeZone;

    formatter = new Intl.DateTimeFormat(LOCALE_BY_FORMAT[currentFormat], options);
    formatterCache.set(key, formatter);
  }

  return formatter;
}

function getDateFormatter({ timeZone, withWeekday, withYear }) {
  const key = [
    currentFormat,
    timeZone || "local",
    withWeekday ? "weekday" : "no-weekday",
    withYear ? "year" : "no-year",
  ].join("|");
  let formatter = formatterCache.get(key);

  if (!formatter) {
    const options = {
      day: "numeric",
      month: "long",
    };
    if (withWeekday) options.weekday = "long";
    if (withYear) options.year = "numeric";
    if (timeZone) options.timeZone = timeZone;

    formatter = new Intl.DateTimeFormat(LOCALE_BY_FORMAT[currentFormat], options);
    formatterCache.set(key, formatter);
  }

  return formatter;
}

export function formatTime(date, { timeZone, withSeconds = true } = {}) {
  return normalizeSpaces(getTimeFormatter({ timeZone, withSeconds }).format(toDate(date)));
}

export function formatDate(date, { timeZone, withWeekday = true, withYear = true } = {}) {
  return normalizeSpaces(
    getDateFormatter({ timeZone, withWeekday, withYear }).format(toDate(date)),
  );
}

export function formatAlarmTime(value) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(value ?? ""));
  if (!match) return String(value ?? "");

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return String(value);

  const date = new Date(Date.UTC(2000, 0, 1, hours, minutes));
  return formatTime(date, { timeZone: "UTC", withSeconds: false });
}

export function formatDuration(ms, { withHours = "auto", withCentiseconds = false } = {}) {
  const total = Math.max(0, Math.floor(Number(ms) || 0));
  const hours = Math.floor(total / 3600000);
  const minutes = Math.floor((total % 3600000) / 60000);
  const seconds = Math.floor((total % 60000) / 1000);
  const centiseconds = Math.floor((total % 1000) / 10);
  const pad = (value) => String(value).padStart(2, "0");
  const showHours = withHours === true || (withHours === "auto" && hours > 0);

  const parts = [];
  if (showHours) parts.push(pad(hours));
  parts.push(pad(minutes), pad(seconds));

  const core = parts.join(":");
  return withCentiseconds ? `${core}.${pad(centiseconds)}` : core;
}
