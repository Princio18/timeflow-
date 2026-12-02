import { openDB } from "idb";
import { migrateAlarmRecord, normalizeAlarm } from "../utils/alarmModel";

export const DB_NAME = "TIMEFLOW_DB";
export const DB_VERSION = 2;
export const SETTINGS_KEY = "app";

const RETRYABLE_ERRORS = new Set([
  "AbortError",
  "DatabaseClosedError",
  "InvalidStateError",
  "NotFoundError",
  "TransactionInactiveError",
  "UnknownError",
  "VersionError",
]);

let dbPromise = null;

function createAlarmStore(db, transaction) {
  return db.objectStoreNames.contains("alarms")
    ? transaction.objectStore("alarms")
    : db.createObjectStore("alarms", { keyPath: "id" });
}

export function initDatabase() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      async upgrade(db, oldVersion, _newVersion, transaction) {
        if (!db.objectStoreNames.contains("settings")) {
          db.createObjectStore("settings");
        }
        if (!db.objectStoreNames.contains("alarmHistory")) {
          db.createObjectStore("alarmHistory", { keyPath: "id", autoIncrement: true });
        }

        const alarms = createAlarmStore(db, transaction);

        if (oldVersion > 0 && oldVersion < 2) {
          const legacyAlarms = await transaction.objectStore("settings").get("alarms");
          if (Array.isArray(legacyAlarms)) {
            for (const raw of legacyAlarms) {
              const migrated = migrateAlarmRecord(raw);
              if (migrated) alarms.put(normalizeAlarm(migrated));
            }
          }

          const existing = await alarms.getAll();
          for (const raw of existing) {
            alarms.put(normalizeAlarm(migrateAlarmRecord(raw)));
          }
        }
      },
    })
      .then((db) => {
        const reset = () => {
          dbPromise = null;
        };

        db.onclose = reset;
        db.onversionchange = () => {
          db.close();
          reset();
        };
        return db;
      })
      .catch((error) => {
        dbPromise = null;
        throw error;
      });
  }

  return dbPromise;
}

function isRetryable(error) {
  if (RETRYABLE_ERRORS.has(error?.name)) return true;
  return /database|connection|transaction|indexeddb/i.test(error?.message ?? "");
}

async function withDatabase(operation) {
  try {
    return await operation(await initDatabase());
  } catch (error) {
    if (!isRetryable(error)) throw error;
    dbPromise = null;
    return operation(await initDatabase());
  }
}

export async function getSettings() {
  return withDatabase(async (db) => (await db.get("settings", SETTINGS_KEY)) ?? null);
}

export async function saveSettings(settings) {
  return withDatabase(async (db) => {
    await db.put("settings", settings, SETTINGS_KEY);
  });
}

export async function getAlarms() {
  return withDatabase(async (db) => {
    const alarms = await db.getAll("alarms");
    return alarms.map(normalizeAlarm).sort((a, b) => a.time.localeCompare(b.time));
  });
}

export async function saveAlarm(alarm) {
  return withDatabase(async (db) => {
    const normalized = normalizeAlarm(alarm);
    await db.put("alarms", normalized);
    return normalized;
  });
}

export async function deleteAlarmRecord(id) {
  return withDatabase(async (db) => {
    await db.delete("alarms", id);
  });
}

export async function getAlarmHistory() {
  return withDatabase(async (db) => {
    const history = await db.getAll("alarmHistory");
    return history.sort((a, b) => (b.triggeredAt ?? 0) - (a.triggeredAt ?? 0));
  });
}

export async function addAlarmHistory(event) {
  return withDatabase(async (db) => {
    const id = await db.add("alarmHistory", event);
    return { ...event, id };
  });
}
