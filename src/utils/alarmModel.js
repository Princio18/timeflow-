import { hasRepeat, normalizeRepeatDays, summarizeRepeatDays } from "./alarmRepeat";
import { parseAlarmTime, formatStoredAlarmTime } from "./alarmTime";

function newId() {
  return globalThis.crypto?.randomUUID?.() ?? `alarm-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function normalizeLabel(value) {
  return String(value ?? "").trim().slice(0, 60);
}

function normalizeMelodyId(value) {
  return typeof value === "string" && value ? value : null;
}

function normalizeTimestamp(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
}

export function migrateAlarmRecord(raw) {
  if (!raw || typeof raw !== "object") return null;

  const legacyLabel = [raw.label, raw.title, raw.message].find(
    (value) => typeof value === "string" && value.trim(),
  );

  return {
    ...raw,
    label: normalizeLabel(legacyLabel),
    melodyId: normalizeMelodyId(raw.melodyId ?? raw.audio),
    repeatDays: normalizeRepeatDays(raw.repeatDays ?? raw.days ?? []),
    time: parseAlarmTime(raw.time) ? formatStoredAlarmTime(
      parseAlarmTime(raw.time).hours,
      parseAlarmTime(raw.time).minutes,
    ) : "07:00",
  };
}

export function normalizeAlarm(raw) {
  const migrated = migrateAlarmRecord(raw) ?? {};
  const parsed = parseAlarmTime(migrated.time) ?? { hours: 7, minutes: 0 };

  return {
    id: typeof migrated.id === "string" && migrated.id ? migrated.id : newId(),
    time: formatStoredAlarmTime(parsed.hours, parsed.minutes),
    repeatDays: normalizeRepeatDays(migrated.repeatDays ?? []),
    label: normalizeLabel(migrated.label),
    melodyId: normalizeMelodyId(migrated.melodyId),
    enabled: migrated.enabled !== false,
    createdAt: normalizeTimestamp(migrated.createdAt) ?? Date.now(),
    lastTriggeredAt: normalizeTimestamp(migrated.lastTriggeredAt),
  };
}

export function createAlarm(input) {
  return normalizeAlarm({ ...input, id: input?.id ?? newId(), createdAt: Date.now() });
}

export function getAlarmSubtitle(alarm, t) {
  const label = normalizeLabel(alarm?.label);
  const repeated = hasRepeat(alarm?.repeatDays ?? []);
  const repeat = summarizeRepeatDays(alarm?.repeatDays ?? [], t);

  if (!label && !repeated) return t("alarms.defaultLabel");
  if (label && !repeated) return label;
  if (!label && repeated) return repeat;
  return `${label}, ${repeat}`;
}

export function alarmAfterDismiss(alarm) {
  return hasRepeat(alarm?.repeatDays ?? [])
    ? alarm
    : { ...alarm, enabled: false };
}

export function alarmAfterReactivation(alarm) {
  return { ...alarm, enabled: true, lastTriggeredAt: null };
}

export { hasRepeat, summarizeRepeatDays } from "./alarmRepeat";
