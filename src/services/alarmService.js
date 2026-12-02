import { addAlarmHistory, deleteAlarmRecord, getAlarmHistory, getAlarms, getSettings, saveAlarm } from "../db/database";
import { getLanguage, translate } from "../i18n";
import { subscribeSecond } from "./tickerService";
import { showNotification } from "./audioService";
import * as audioService from "./audioService";
import { alarmAfterDismiss, alarmAfterReactivation, createAlarm as buildAlarm, normalizeAlarm } from "../utils/alarmModel";
import { hasRepeat } from "../utils/alarmRepeat";
import { getMissedOccurrence, isAlarmDue } from "../utils/alarmTime";
import { formatAlarmTime } from "../utils/timeFormat";
import { getMelodyCatalog } from "../utils/melodies";

const CHANNEL_NAME = "timeflow-alarms";
const AUTO_STOP_MS = 5 * 60 * 1000;
const instanceId =
  globalThis.crypto?.randomUUID?.() ?? `tab-${Date.now()}-${Math.random().toString(36).slice(2)}`;

let state = {
  alarms: [],
  history: [],
  ringingAlarmId: null,
  settings: { defaultVolume: 80, notificationsEnabled: false },
  ready: false,
  error: null,
};
let initPromise = null;
let channel = null;
let unsubscribeTick = null;
let ringingStartedAt = null;
let testTimer = null;
let testTimerAlarmId = null;
let visibilityBound = false;
const listeners = new Set();

function notify() {
  listeners.forEach((listener) => listener(state));
}

function setState(next) {
  state = next;
  notify();
}

function sortAlarms(alarms) {
  return [...alarms].sort((a, b) => a.time.localeCompare(b.time));
}

function upsertAlarm(alarms, alarm) {
  const others = alarms.filter((item) => item.id !== alarm.id);
  return sortAlarms([...others, alarm]);
}

function broadcast(message) {
  channel?.postMessage?.({ ...message, source: instanceId });
}

function localized(key, variables) {
  return translate(getLanguage(), key, variables);
}

function reportStorageError() {
  setState({ ...state, error: localized("alarms.storageError") });
}

function cancelTestTimer(alarmId) {
  if (!testTimer || (alarmId && testTimerAlarmId !== alarmId)) return;
  clearTimeout(testTimer);
  testTimer = null;
  testTimerAlarmId = null;
}

async function recordHistory(event) {
  const record = { ...event, createdAt: Date.now() };
  const saved = await addAlarmHistory(record).catch(() => record);
  setState({ ...state, history: [saved, ...state.history] });
  return saved;
}

async function recoverMissedAlarms(alarms, now = new Date()) {
  const updates = [];

  for (const alarm of alarms) {
    const previous = getMissedOccurrence(alarm, now);
    if (!previous) continue;

    const updated = {
      ...alarm,
      lastTriggeredAt: previous.getTime(),
      enabled: hasRepeat(alarm.repeatDays) ? alarm.enabled : false,
    };
    await saveAlarm(updated);
    updates.push(updated);
    await recordHistory({
      type: "missed",
      alarmId: alarm.id,
      time: alarm.time,
      label: alarm.label,
      triggeredAt: previous.getTime(),
    });
  }

  return updates;
}

async function triggerAlarm(alarm, now = new Date(), { announce = true } = {}) {
  if (!alarm || state.ringingAlarmId) return;

  const triggered = normalizeAlarm({ ...alarm, lastTriggeredAt: now.getTime() });
  cancelTestTimer(triggered.id);
  ringingStartedAt = now.getTime();
  setState({
    ...state,
    alarms: upsertAlarm(state.alarms, triggered),
    ringingAlarmId: triggered.id,
  });

  void saveAlarm(triggered).catch(reportStorageError);
  void audioService.playMelody({
    melodyId: triggered.melodyId,
    volume: state.settings.defaultVolume,
    loop: true,
  });
  void recordHistory({
    type: "triggered",
    alarmId: triggered.id,
    time: triggered.time,
    label: triggered.label,
    triggeredAt: now.getTime(),
  }).catch(() => {});

  const time = formatAlarmTime(triggered.time);
  const label = triggered.label || localized("alarms.defaultLabel");
  showNotification(
    localized("alarms.titleSingular"),
    localized("alarms.notificationBody", { time, label }),
  );

  if (announce) {
    broadcast({ type: "ringing", alarm: triggered, triggeredAt: now.getTime() });
  }
}

function checkAlarms() {
  const now = new Date();

  if (state.ringingAlarmId) {
    if (ringingStartedAt && now.getTime() - ringingStartedAt >= AUTO_STOP_MS) {
      dismissRingingAlarm({ unanswered: true });
    }
    return;
  }

  const due = state.alarms.find((alarm) => isAlarmDue(alarm, now));
  if (due) triggerAlarm(due, now);
}

function handleVisibilityChange() {
  if (typeof document !== "undefined" && document.visibilityState === "visible") {
    checkAlarms();
  }
}

function bindVisibility() {
  if (visibilityBound || typeof document === "undefined") return;
  document.addEventListener("visibilitychange", handleVisibilityChange);
  visibilityBound = true;
}

function unbindVisibility() {
  if (!visibilityBound || typeof document === "undefined") return;
  document.removeEventListener("visibilitychange", handleVisibilityChange);
  visibilityBound = false;
}

export function getAlarmState() {
  return state;
}

export function setAlarmServiceSettings(settings) {
  setState({
    ...state,
    settings: {
      defaultVolume: Number(settings?.defaultVolume ?? 80),
      notificationsEnabled: settings?.notificationsEnabled === true,
    },
  });
}

export function clearAlarmError() {
  if (!state.error) return;
  setState({ ...state, error: null });
}

export function subscribeAlarmState(listener) {
  listeners.add(listener);
  listener(state);
  return () => {
    listeners.delete(listener);
  };
}

export function initAlarmService() {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const [alarms, history, settings] = await Promise.all([
      getAlarms().catch(() => []),
      getAlarmHistory().catch(() => []),
      getSettings().catch(() => null),
    ]);

    setState({
      alarms: sortAlarms(alarms.map(normalizeAlarm)),
      history,
      ringingAlarmId: null,
      settings: {
        defaultVolume: Number(settings?.defaultVolume ?? 80),
        notificationsEnabled: settings?.notificationsEnabled === true,
      },
      ready: true,
      error: null,
    });

    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = (event) => {
        const message = event.data;
        if (!message || message.source === instanceId) return;

        if (message.type === "ringing" && message.alarm) {
          ringingStartedAt = message.triggeredAt ?? Date.now();
          setState({
            ...state,
            alarms: upsertAlarm(state.alarms, normalizeAlarm(message.alarm)),
            ringingAlarmId: message.alarm.id,
          });
          return;
        }

        if (message.type === "dismissed") {
          audioService.stop();
          ringingStartedAt = null;
          setState({ ...state, ringingAlarmId: null });
          void refreshAlarms();
          return;
        }

        if (message.type === "sync") {
          void refreshAlarms();
        }
      };
    }

    try {
      const recovered = await recoverMissedAlarms(state.alarms);
      if (recovered.length > 0) {
        setState({ ...state, alarms: sortAlarms(recovered.reduce(upsertAlarm, state.alarms)) });
      }
    } catch {
      reportStorageError();
    }

    bindVisibility();
    unsubscribeTick = subscribeSecond(checkAlarms);
    checkAlarms();
    return state;
  })();

  return initPromise;
}

async function refreshAlarms() {
  const [alarms, history] = await Promise.all([
    getAlarms().catch(() => state.alarms),
    getAlarmHistory().catch(() => state.history),
  ]);
  setState({
    ...state,
    alarms: sortAlarms(alarms.map(normalizeAlarm)),
    history,
  });
}

export async function createAlarmRecord(input) {
  const alarm = buildAlarm(input);
  setState({ ...state, alarms: upsertAlarm(state.alarms, alarm), error: null });
  broadcast({ type: "sync" });
  try {
    await saveAlarm(alarm);
  } catch {
    reportStorageError();
  }
  return alarm;
}

export async function updateAlarmRecord(input) {
  const alarm = normalizeAlarm(input);
  cancelTestTimer(alarm.id);
  setState({ ...state, alarms: upsertAlarm(state.alarms, alarm), error: null });
  broadcast({ type: "sync" });
  try {
    await saveAlarm(alarm);
  } catch {
    reportStorageError();
  }
  return alarm;
}

export async function deleteAlarmById(id) {
  const alarm = state.alarms.find((item) => item.id === id);
  cancelTestTimer(id);

  if (state.ringingAlarmId === id) {
    audioService.stop();
    ringingStartedAt = null;
  }

  setState({
    ...state,
    alarms: state.alarms.filter((item) => item.id !== id),
    ringingAlarmId: state.ringingAlarmId === id ? null : state.ringingAlarmId,
  });
  broadcast({ type: "sync" });

  try {
    await deleteAlarmRecord(id);
  } catch {
    if (alarm) setState({ ...state, alarms: upsertAlarm(state.alarms, alarm) });
    reportStorageError();
  }

  void recordHistory({
    type: "deleted",
    alarmId: id,
    time: alarm?.time ?? "",
    label: alarm?.label ?? "",
    triggeredAt: Date.now(),
  }).catch(() => {});
}

export async function setAlarmEnabled(id, enabled) {
  const alarm = state.alarms.find((item) => item.id === id);
  if (!alarm) return null;

  cancelTestTimer(id);

  const updated = enabled
    ? alarmAfterReactivation(alarm)
    : { ...alarm, enabled: false };
  const shouldStopRinging = !enabled && state.ringingAlarmId === id;

  if (shouldStopRinging) {
    audioService.stop();
    ringingStartedAt = null;
  }

  setState({
    ...state,
    alarms: upsertAlarm(state.alarms, updated),
    ringingAlarmId: shouldStopRinging ? null : state.ringingAlarmId,
  });

  if (shouldStopRinging) {
    void recordHistory({
      type: "dismissed",
      alarmId: id,
      time: alarm.time,
      label: alarm.label,
      triggeredAt: Date.now(),
    }).catch(() => {});
  }

  try {
    const saved = await saveAlarm(updated);
    setState({ ...state, alarms: upsertAlarm(state.alarms, saved), error: null });
    broadcast({ type: "sync" });
    return saved;
  } catch {
    setState({ ...state, alarms: upsertAlarm(state.alarms, alarm) });
    reportStorageError();
    return alarm;
  }
}

export async function dismissRingingAlarm({ unanswered = false } = {}) {
  const alarm = state.alarms.find((item) => item.id === state.ringingAlarmId);

  audioService.stop();
  cancelTestTimer(alarm?.id);
  ringingStartedAt = null;

  if (!alarm) {
    setState({ ...state, ringingAlarmId: null });
    return;
  }

  const next = alarmAfterDismiss(alarm);
  const optimistic = next === alarm ? alarm : next;

  setState({
    ...state,
    alarms: upsertAlarm(state.alarms, optimistic),
    ringingAlarmId: null,
  });
  broadcast({ type: "dismissed", alarm: optimistic });

  void recordHistory({
    type: unanswered ? "unanswered" : "dismissed",
    alarmId: alarm.id,
    time: alarm.time,
    label: alarm.label,
    triggeredAt: Date.now(),
  }).catch(() => {});

  if (next === alarm) return;

  try {
    const saved = await saveAlarm(next);
    setState({ ...state, alarms: upsertAlarm(state.alarms, saved), error: null });
    broadcast({ type: "dismissed", alarm: saved });
  } catch {
    reportStorageError();
  }
}

export async function scheduleTestAlarm() {
  const target = new Date(Date.now() + 10_000);
  const time = `${String(target.getHours()).padStart(2, "0")}:${String(
    target.getMinutes(),
  ).padStart(2, "0")}`;
  const [melody] = getMelodyCatalog(localized);
  const alarm = await createAlarmRecord({
    time,
    repeatDays: [],
    label: localized("alarms.testAlarmLabel"),
    melodyId: melody?.id ?? null,
    enabled: false,
  });

  cancelTestTimer();
  testTimerAlarmId = alarm.id;
  testTimer = setTimeout(() => {
    testTimer = null;
    testTimerAlarmId = null;
    const current = state.alarms.find((item) => item.id === alarm.id);
    if (!current || current.enabled !== false || state.ringingAlarmId) return;

    const enabled = { ...current, enabled: true };
    setState({ ...state, alarms: upsertAlarm(state.alarms, enabled) });
    triggerAlarm(enabled, new Date());
  }, 10_000);

  return alarm;
}

export function stopAlarmService() {
  cancelTestTimer();
  unbindVisibility();
  unsubscribeTick?.();
  unsubscribeTick = null;
  channel?.close?.();
  channel = null;
  initPromise = null;
  audioService.stop();
}
