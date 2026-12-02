import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { subscribeSecond } from "./tickerService";
import { getStoredTheme, THEME_STORAGE_KEY, applyTheme } from "./themeService";

describe("settings utilities", () => {
  it("fills missing values with defaults and sanitizes stored values", async () => {
    const { DEFAULT_SETTINGS, mergeSettings } = await import("../utils/settings");
    const merged = mergeSettings({ timeFormat: "en", theme: "bright", defaultVolume: 250 });

    expect(merged).toEqual({
      ...DEFAULT_SETTINGS,
      timeFormat: "en",
      language: "fr",
      theme: "dark",
      defaultVolume: 100,
    });
  });
});

describe("themeService", () => {
  afterEach(() => {
    window.localStorage.removeItem(THEME_STORAGE_KEY);
    document.documentElement.removeAttribute("data-theme");
  });

  it("mirrors the applied theme into localStorage and the document", () => {
    expect(applyTheme("light")).toBe("light");
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(getStoredTheme()).toBe("light");

    applyTheme("dark");
    expect(getStoredTheme()).toBe("dark");
  });
});

describe("tickerService", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-24T14:30:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("publishes fresh dates and stops when the last subscriber leaves", () => {
    const received = [];
    const unsubscribe = subscribeSecond((date) => received.push(date.toISOString()));

    expect(received).toHaveLength(1);
    vi.advanceTimersByTime(2500);
    expect(received).toHaveLength(3);
    expect(received.at(-1)).toMatch(/^2026-11-24T14:30:02\.00\dZ$/);

    unsubscribe();
    vi.advanceTimersByTime(3000);
    expect(received).toHaveLength(3);
  });
});
