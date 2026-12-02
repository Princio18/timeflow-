import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, mergeSettings } from "./settings";

describe("settings", () => {
  it("fills missing values with defaults and sanitizes stored values", () => {
    const merged = mergeSettings({ timeFormat: "en", theme: "bright", defaultVolume: 250 });

    expect(merged).toEqual({
      ...DEFAULT_SETTINGS,
      timeFormat: "en",
      language: "fr",
      theme: "dark",
      defaultVolume: 100,
    });
  });

  it("restores independent language and time format values", () => {
    const merged = mergeSettings({
      timeFormat: "en",
      language: "fr",
      showSeconds: false,
    });

    expect(merged).toMatchObject({
      timeFormat: "en",
      language: "fr",
      showSeconds: false,
    });
  });

  it("no longer exposes any language/time synchronization flag", () => {
    const merged = mergeSettings({ syncLanguage: true });

    expect(merged).not.toHaveProperty("syncLanguage");
  });

  it("normalizes the manual theme override and its expiry", () => {
    expect(
      mergeSettings({ themeOverride: "light", themeOverrideUntil: 1234 }),
    ).toMatchObject({ themeOverride: "light", themeOverrideUntil: 1234 });

    expect(
      mergeSettings({ themeOverride: "auto", themeOverrideUntil: "never" }),
    ).toMatchObject({ themeOverride: null, themeOverrideUntil: 0 });
  });
});
