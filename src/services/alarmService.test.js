import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as audioService from "./audioService";
import * as database from "../db/database";
import {
  createAlarmRecord,
  deleteAlarmById,
  dismissRingingAlarm,
  getAlarmState,
  initAlarmService,
  scheduleTestAlarm,
  setAlarmEnabled,
  stopAlarmService,
} from "./alarmService";

vi.mock("./audioService", () => ({
  playMelody: vi.fn().mockResolvedValue(true),
  previewMelody: vi.fn().mockResolvedValue(true),
  requestNotificationPermission: vi.fn().mockResolvedValue("granted"),
  showNotification: vi.fn(),
  stop: vi.fn(),
  unlockAudio: vi.fn(),
}));

vi.mock("../db/database", () => ({
  DB_NAME: "test",
  DB_VERSION: 2,
  SETTINGS_KEY: "app",
  getAlarms: vi.fn().mockResolvedValue([]),
  getAlarmHistory: vi.fn().mockResolvedValue([]),
  getSettings: vi.fn().mockResolvedValue(null),
  saveAlarm: vi.fn(async (alarm) => alarm),
  deleteAlarmRecord: vi.fn().mockResolvedValue(undefined),
  addAlarmHistory: vi.fn(async (event) => ({ ...event, id: 1 })),
  saveSettings: vi.fn().mockResolvedValue(undefined),
  initDatabase: vi.fn().mockResolvedValue(undefined),
}));

describe("alarmService test alarm", () => {
  beforeEach(async () => {
    stopAlarmService();
    vi.clearAllMocks();
    await initAlarmService();
  });

  afterEach(() => {
    stopAlarmService();
    vi.useRealTimers();
  });

  it("rings after ten seconds with the first available melody", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-02T10:00:00Z"));

    const alarm = await scheduleTestAlarm();
    expect(alarm.melodyId).toMatch(/\.mp3$/);

    await vi.advanceTimersByTimeAsync(10_001);

    const state = getAlarmState();
    expect(state.ringingAlarmId).toBe(alarm.id);
    expect(state.alarms.find((item) => item.id === alarm.id)).toMatchObject({
      enabled: true,
    });
    expect(audioService.playMelody).toHaveBeenCalledWith(
      expect.objectContaining({ melodyId: alarm.melodyId, loop: true }),
    );

    await dismissRingingAlarm();
    expect(getAlarmState().ringingAlarmId).toBeNull();
  });

  it("cancels the pending test timer when the alarm is deleted", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-02T10:00:00Z"));

    const alarm = await scheduleTestAlarm();
    await deleteAlarmById(alarm.id);
    await vi.advanceTimersByTimeAsync(11_000);

    expect(getAlarmState().ringingAlarmId).toBeNull();
    expect(audioService.playMelody).not.toHaveBeenCalled();
  });

  it("toggles immediately and only rejects the change if saving fails", async () => {
    const alarm = await createAlarmRecord({
      time: "07:00",
      repeatDays: [],
      label: "Switch",
      melodyId: null,
      enabled: true,
    });

    let resolveSave;
    database.saveAlarm.mockImplementationOnce(
      () => new Promise((resolve) => {
        resolveSave = resolve;
      }),
    );

    const pending = setAlarmEnabled(alarm.id, false);
    expect(getAlarmState().alarms.find((item) => item.id === alarm.id)?.enabled).toBe(false);

    resolveSave({ ...alarm, enabled: false });
    await pending;
    expect(getAlarmState().alarms.find((item) => item.id === alarm.id)?.enabled).toBe(false);

    database.saveAlarm.mockRejectedValueOnce(new Error("save failed"));
    await setAlarmEnabled(alarm.id, true);

    const state = getAlarmState();
    expect(state.alarms.find((item) => item.id === alarm.id)?.enabled).toBe(false);
    expect(state.error).toBeTruthy();
  });
});
