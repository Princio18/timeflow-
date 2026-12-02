import { hasRepeat, normalizeRepeatDays, summarizeRepeatDays } from "./alarmRepeat";

export function parseAlarmTime(value) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(value ?? ""));
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;

  return { hours, minutes };
}

export function formatStoredAlarmTime(hours, minutes) {
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function alarmTimeOnDate(time, base) {
  const parsed = parseAlarmTime(time);
  if (!parsed) return null;

  return new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate(),
    parsed.hours,
    parsed.minutes,
    0,
    0,
  );
}

export function getOccurrenceKey(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const pad = (number) => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function getNextOccurrence(alarm, now = new Date()) {
  const parsed = parseAlarmTime(alarm?.time);
  if (!parsed) return null;

  const days = normalizeRepeatDays(alarm?.repeatDays ?? []);
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (days.length === 0) {
    const candidate = alarmTimeOnDate(alarm.time, base);
    return candidate.getTime() > now.getTime() ? candidate : new Date(candidate.getTime() + 86400000);
  }

  for (let offset = 0; offset <= 7; offset += 1) {
    const day = new Date(base);
    day.setDate(base.getDate() + offset);
    if (!days.includes(day.getDay())) continue;

    const candidate = alarmTimeOnDate(alarm.time, day);
    if (candidate.getTime() > now.getTime()) return candidate;
  }

  return null;
}

export function getPreviousOccurrence(alarm, now = new Date()) {
  const parsed = parseAlarmTime(alarm?.time);
  if (!parsed) return null;

  const days = normalizeRepeatDays(alarm?.repeatDays ?? []);
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  for (let offset = 0; offset <= 7; offset += 1) {
    const day = new Date(base);
    day.setDate(base.getDate() - offset);
    if (days.length > 0 && !days.includes(day.getDay())) continue;

    const candidate = alarmTimeOnDate(alarm.time, day);
    if (candidate.getTime() < now.getTime()) return candidate;
  }

  return null;
}

export function getMissedOccurrence(alarm, now = new Date()) {
  if (!alarm?.enabled) return null;

  const previous = getPreviousOccurrence(alarm, now);
  if (!previous) return null;
  if (alarm.createdAt && previous.getTime() < alarm.createdAt) return null;
  if (alarm.lastTriggeredAt && alarm.lastTriggeredAt >= previous.getTime()) return null;
  if (now.getTime() - previous.getTime() <= 60_000) return null;

  return previous;
}

export function isAlarmDue(alarm, now = new Date()) {
  if (!alarm?.enabled) return false;

  const candidate = alarmTimeOnDate(alarm.time, now);
  if (!candidate || getOccurrenceKey(candidate) !== getOccurrenceKey(now)) return false;
  if (alarm.createdAt && candidate.getTime() < alarm.createdAt) return false;

  const days = normalizeRepeatDays(alarm.repeatDays ?? []);
  if (days.length > 0 && !days.includes(now.getDay())) return false;

  if (alarm.lastTriggeredAt && getOccurrenceKey(alarm.lastTriggeredAt) === getOccurrenceKey(now)) {
    return false;
  }

  return true;
}

export function formatNextAlarmText(alarm, now, t) {
  const next = getNextOccurrence(alarm, now);
  if (!next) return t("alarms.repeatNever");

  const totalMinutes = Math.max(0, Math.ceil((next.getTime() - now.getTime()) / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) return t("alarms.ringsInMinutes", { minutes: Math.max(1, minutes) });
  return t("alarms.ringsInHoursMinutes", { hours, minutes });
}
