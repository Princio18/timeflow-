import { beforeEach, describe, expect, it } from "vitest";
import { getLanguage, setLanguage, translate } from "../i18n";
import { formatTime, setTimeFormat } from "./timeFormat";

const SAMPLE_TIME = new Date("2026-11-24T14:30:05Z");

function timeLabel() {
  return translate(getLanguage(), "nav.clock");
}

function timeValue() {
  return formatTime(SAMPLE_TIME, { timeZone: "UTC" });
}

describe("language and time format independence", () => {
  beforeEach(() => {
    setLanguage("fr");
    setTimeFormat("fr");
  });

  it("changing the language never changes the displayed time", () => {
    const before = timeValue();
    expect(before).toBe("14:30:05");

    setLanguage("en");

    expect(timeLabel()).toBe("Clock");
    expect(timeValue()).toBe(before);
  });

  it("changing the time format never changes the interface labels", () => {
    setLanguage("en");
    const label = timeLabel();

    setTimeFormat("en");

    expect(label).toBe("Clock");
    expect(timeLabel()).toBe("Clock");
    expect(timeValue()).toBe("2:30:05 PM");
  });

  it("supports the four language and format combinations", () => {
    const combinations = [
      { language: "fr", timeFormat: "fr", label: "Horloge", time: "14:30:05" },
      { language: "fr", timeFormat: "en", label: "Horloge", time: "2:30:05 PM" },
      { language: "en", timeFormat: "fr", label: "Clock", time: "14:30:05" },
      { language: "en", timeFormat: "en", label: "Clock", time: "2:30:05 PM" },
    ];

    for (const combination of combinations) {
      setLanguage(combination.language);
      setTimeFormat(combination.timeFormat);

      expect(timeLabel()).toBe(combination.label);
      expect(timeValue()).toBe(combination.time);
    }
  });
});
