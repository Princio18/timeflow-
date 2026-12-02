import { describe, expect, it } from "vitest";
import fr from "../i18n/fr";
import en from "../i18n/en";
import { getAlarmSubtitle, migrateAlarmRecord, normalizeAlarm, alarmAfterDismiss, alarmAfterReactivation } from "./alarmModel";
import { summarizeRepeatDays } from "./alarmRepeat";
import {
  formatNextAlarmText,
  getMissedOccurrence,
  getNextOccurrence,
  getOccurrenceKey,
  isAlarmDue,
} from "./alarmTime";

function resolve(source, key) {
  return key.split(".").reduce((value, part) => value?.[part], source);
}

function translator(source = fr) {
  return (key, variables = {}) => {
    const value = resolve(source, key) ?? key;
    return String(value).replace(/\{(\w+)\}/g, (_, name) => variables[name] ?? "");
  };
}

const t = translator();
const tEn = translator(en);

describe("summarizeRepeatDays", () => {
  it("handles never, one day, several days, weekdays, weekends and every day", () => {
    expect(summarizeRepeatDays([], t)).toBe("Jamais");
    expect(summarizeRepeatDays([1], t)).toBe("Tous les lundis");
    expect(summarizeRepeatDays([1, 3, 5], t)).toBe("Lun, Mer, Ven");
    expect(summarizeRepeatDays([1, 2, 3, 4, 5], t)).toBe("En semaine");
    expect(summarizeRepeatDays([0, 6], t)).toBe("Week-end");
    expect(summarizeRepeatDays([0, 1, 2, 3, 4, 5, 6], t)).toBe("Tous les jours");
    expect(summarizeRepeatDays([1], tEn)).toBe("Every Monday");
  });
});

describe("getAlarmSubtitle", () => {
  const base = { time: "07:00", repeatDays: [], label: "" };

  it("returns the default label when there is no label and no repeat", () => {
    expect(getAlarmSubtitle(base, t)).toBe("Alarme");
  });

  it("returns only the label", () => {
    expect(getAlarmSubtitle({ ...base, label: "Réunion" }, t)).toBe("Réunion");
  });

  it("returns only the repeat summary", () => {
    expect(getAlarmSubtitle({ ...base, repeatDays: [1] }, t)).toBe("Tous les lundis");
  });

  it("joins label and repeat with a comma", () => {
    expect(getAlarmSubtitle({ ...base, label: "Réunion", repeatDays: [1] }, t)).toBe(
      "Réunion, Tous les lundis",
    );
  });
});

describe("getNextOccurrence", () => {
  it("uses today when the time is still ahead for a one-time alarm", () => {
    const now = new Date(2026, 4, 12, 6, 0, 0);
    const next = getNextOccurrence({ time: "07:30", repeatDays: [] }, now);
    expect(next).toEqual(new Date(2026, 4, 12, 7, 30, 0));
  });

  it("uses tomorrow once the time has passed", () => {
    const now = new Date(2026, 4, 12, 8, 0, 0);
    const next = getNextOccurrence({ time: "07:30", repeatDays: [] }, now);
    expect(next).toEqual(new Date(2026, 4, 13, 7, 30, 0));
  });

  it("finds the next selected weekday", () => {
    const monday = new Date(2026, 4, 11, 9, 0, 0);
    const next = getNextOccurrence({ time: "07:00", repeatDays: [1] }, monday);
    expect(next).toEqual(new Date(2026, 4, 18, 7, 0, 0));
  });

  it("crosses midnight when the next selected day is tomorrow", () => {
    const friday = new Date(2026, 4, 15, 23, 30, 0);
    const next = getNextOccurrence({ time: "00:30", repeatDays: [6] }, friday);
    expect(next).toEqual(new Date(2026, 4, 16, 0, 30, 0));
  });

  it("formats the live countdown", () => {
    const now = new Date(2026, 4, 12, 6, 0, 0);
    expect(formatNextAlarmText({ time: "09:12", repeatDays: [] }, now, t)).toBe(
      "Sonne dans 3 h 12 min",
    );
  });
});

describe("isAlarmDue", () => {
  it("triggers only during the alarm minute and selected day", () => {
    const now = new Date(2026, 4, 11, 7, 0, 20);
    expect(isAlarmDue({ time: "07:00", repeatDays: [], enabled: true }, now)).toBe(true);
    expect(isAlarmDue({ time: "07:01", repeatDays: [], enabled: true }, now)).toBe(false);
    expect(isAlarmDue({ time: "07:00", repeatDays: [2], enabled: true }, now)).toBe(false);
  });

  it("does not trigger twice for the same occurrence", () => {
    const now = new Date(2026, 4, 11, 7, 0, 20);
    expect(
      isAlarmDue(
        {
          time: "07:00",
          repeatDays: [],
          enabled: true,
          lastTriggeredAt: now.getTime(),
        },
        now,
      ),
    ).toBe(false);
  });

  it("ignores disabled alarms", () => {
    const now = new Date(2026, 4, 11, 7, 0, 20);
    expect(isAlarmDue({ time: "07:00", repeatDays: [], enabled: false }, now)).toBe(false);
  });

  it("does not fire in the minute it was created after the minute started", () => {
    const now = new Date(2026, 4, 11, 7, 0, 20);
    expect(
      isAlarmDue(
        {
          time: "07:00",
          repeatDays: [],
          enabled: true,
          createdAt: new Date(2026, 4, 11, 7, 0, 10).getTime(),
        },
        now,
      ),
    ).toBe(false);
  });

  it("builds a stable occurrence key", () => {
    expect(getOccurrenceKey(new Date(2026, 0, 2, 3, 4))).toBe("2026-01-02T03:04");
  });
});

describe("getMissedOccurrence", () => {
  const now = new Date(2026, 4, 18, 8, 0, 0);

  it("finds a repeated occurrence missed since the last trigger", () => {
    const previous = getMissedOccurrence(
      {
        time: "07:00",
        repeatDays: [1],
        enabled: true,
        lastTriggeredAt: new Date(2026, 4, 11, 7, 0, 0).getTime(),
      },
      now,
    );
    expect(previous).toEqual(new Date(2026, 4, 18, 7, 0, 0));
  });

  it("ignores an occurrence already triggered", () => {
    const previous = getMissedOccurrence(
      {
        time: "07:00",
        repeatDays: [1],
        enabled: true,
        lastTriggeredAt: new Date(2026, 4, 18, 7, 0, 1).getTime(),
      },
      now,
    );
    expect(previous).toBeNull();
  });

  it("ignores occurrences from before the alarm existed", () => {
    const previous = getMissedOccurrence(
      {
        time: "07:00",
        repeatDays: [1],
        enabled: true,
        createdAt: new Date(2026, 4, 18, 7, 30, 0).getTime(),
      },
      now,
    );
    expect(previous).toBeNull();
  });
});

describe("alarm dismissal and reactivation", () => {
  it("disables a one-time alarm after it is stopped", () => {
    const alarm = { id: "a1", repeatDays: [], enabled: true, lastTriggeredAt: 123 };
    expect(alarmAfterDismiss(alarm)).toMatchObject({ enabled: false, lastTriggeredAt: 123 });
  });

  it("keeps a repeated alarm enabled after it is stopped", () => {
    const alarm = { id: "a1", repeatDays: [1, 3], enabled: true, lastTriggeredAt: 123 };
    expect(alarmAfterDismiss(alarm)).toBe(alarm);
  });

  it("reactivates with a fresh occurrence without reconfiguration", () => {
    const alarm = { id: "a1", repeatDays: [], enabled: false, lastTriggeredAt: 123 };
    expect(alarmAfterReactivation(alarm)).toMatchObject({
      enabled: true,
      lastTriggeredAt: null,
      repeatDays: [],
    });
  });
});

describe("alarm migration", () => {
  it("converts legacy title/message/audio fields", () => {
    expect(
      migrateAlarmRecord({
        id: "a1",
        time: "6:05",
        title: "Réveil",
        message: "Sport",
        audio: "morning-bell.mp3",
        days: [1, 3],
      }),
    ).toMatchObject({
      id: "a1",
      time: "06:05",
      label: "Réveil",
      melodyId: "morning-bell.mp3",
      repeatDays: [1, 3],
    });
  });

  it("normalizes a complete alarm model", () => {
    const alarm = normalizeAlarm({
      id: "a1",
      time: "7:05",
      repeatDays: [1, 1, 8],
      label: "x".repeat(70),
      enabled: false,
      createdAt: 123,
    });

    expect(alarm).toMatchObject({
      id: "a1",
      time: "07:05",
      repeatDays: [1],
      enabled: false,
      createdAt: 123,
      lastTriggeredAt: null,
    });
    expect(alarm.label).toHaveLength(60);
  });
});
