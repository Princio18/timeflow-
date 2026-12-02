import { beforeEach, describe, expect, it } from "vitest";
import {
  formatAlarmTime,
  formatDate,
  formatDuration,
  formatTime,
  setTimeFormat,
} from "./timeFormat";

describe("timeFormat", () => {
  beforeEach(() => {
    setTimeFormat("fr");
  });

  it("formats French time in 24-hour mode with seconds", () => {
    const date = new Date("2026-11-24T14:30:05Z");
    expect(formatTime(date, { timeZone: "UTC" })).toBe("14:30:05");
  });

  it("uses h23 at midnight in French", () => {
    const date = new Date("2026-11-24T00:15:00Z");
    expect(formatTime(date, { timeZone: "UTC", withSeconds: false })).toBe("00:15");
  });

  it("formats English time in 12-hour mode with AM/PM", () => {
    setTimeFormat("en");
    const date = new Date("2026-11-24T14:30:05Z");
    expect(formatTime(date, { timeZone: "UTC" })).toBe("2:30:05 PM");
  });

  it("uses h12 at midnight in English", () => {
    setTimeFormat("en");
    const date = new Date("2026-11-24T00:00:00Z");
    expect(formatTime(date, { timeZone: "UTC", withSeconds: false })).toBe("12:00 AM");
  });

  it("formats localized dates", () => {
    const date = new Date("2026-11-24T12:00:00Z");
    expect(formatDate(date, { timeZone: "UTC" })).toBe("mardi 24 novembre 2026");

    setTimeFormat("en");
    expect(formatDate(date, { timeZone: "UTC" })).toBe("Tuesday, November 24, 2026");
  });

  it("formats stored alarm times as wall-clock values", () => {
    expect(formatAlarmTime("14:30")).toBe("14:30");

    setTimeFormat("en");
    expect(formatAlarmTime("14:30")).toBe("2:30 PM");
  });

  it("formats durations with optional hours and centiseconds", () => {
    expect(formatDuration(65000)).toBe("01:05");
    expect(formatDuration(3661000)).toBe("01:01:01");
    expect(formatDuration(12340, { withCentiseconds: true })).toBe("00:12.34");
  });
});
