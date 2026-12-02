import { describe, expect, it } from "vitest";
import {
  getNextThemeBoundary,
  getScheduledTheme,
  isThemeOverrideActive,
  resolveTheme,
} from "./themeSchedule";

describe("theme schedule", () => {
  it("uses the light theme between 07:00 and 18:00 UTC", () => {
    expect(getScheduledTheme(new Date("2026-01-15T06:59:59Z"))).toBe("dark");
    expect(getScheduledTheme(new Date("2026-01-15T07:00:00Z"))).toBe("light");
    expect(getScheduledTheme(new Date("2026-01-15T17:59:59Z"))).toBe("light");
    expect(getScheduledTheme(new Date("2026-01-15T18:00:00Z"))).toBe("dark");
  });

  it("finds the next boundary in UTC", () => {
    expect(getNextThemeBoundary(new Date("2026-01-15T06:30:00Z")).toISOString()).toBe(
      "2026-01-15T07:00:00.000Z",
    );
    expect(getNextThemeBoundary(new Date("2026-01-15T07:00:00Z")).toISOString()).toBe(
      "2026-01-15T18:00:00.000Z",
    );
    expect(getNextThemeBoundary(new Date("2026-01-15T18:00:00Z")).toISOString()).toBe(
      "2026-01-16T07:00:00.000Z",
    );
  });

  it("honours a manual override only until the next boundary", () => {
    const settings = {
      themeOverride: "light",
      themeOverrideUntil: new Date("2026-01-15T18:00:00Z").getTime(),
    };

    expect(isThemeOverrideActive(settings, new Date("2026-01-15T17:59:59Z"))).toBe(true);
    expect(resolveTheme(settings, new Date("2026-01-15T17:59:59Z"))).toBe("light");
    expect(isThemeOverrideActive(settings, new Date("2026-01-15T18:00:00Z"))).toBe(false);
    expect(resolveTheme(settings, new Date("2026-01-15T18:00:00Z"))).toBe("dark");
  });

  it("falls back to the schedule without an override", () => {
    expect(resolveTheme({ themeOverride: null }, new Date("2026-01-15T12:00:00Z"))).toBe(
      "light",
    );
    expect(resolveTheme({ themeOverride: null }, new Date("2026-01-15T22:00:00Z"))).toBe(
      "dark",
    );
  });
});
