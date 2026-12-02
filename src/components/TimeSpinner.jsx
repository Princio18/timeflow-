import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useT } from "../i18n/useT";
import { formatStoredAlarmTime, parseAlarmTime } from "../utils/alarmTime";

function SpinnerButton({ label, onStep, testId, children }) {
  const timeoutRef = useRef(null);
  const intervalRef = useRef(null);

  const stop = () => {
    clearTimeout(timeoutRef.current);
    clearInterval(intervalRef.current);
    timeoutRef.current = null;
    intervalRef.current = null;
  };

  const start = () => {
    stop();
    onStep();
    timeoutRef.current = setTimeout(() => {
      intervalRef.current = setInterval(onStep, 80);
    }, 350);
  };

  useEffect(() => stop, []);

  return (
    <button
      type="button"
      aria-label={label}
      data-testid={testId}
      onPointerDown={(event) => {
        event.preventDefault();
        start();
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(event) => {
        if (event.key === "ArrowUp" || event.key === "ArrowDown") {
          event.preventDefault();
          onStep(event.key === "ArrowUp" ? 1 : -1);
        }
      }}
      className="flex h-8 w-16 items-center justify-center rounded-full text-text-muted hover:bg-surface-2 hover:text-text active:scale-95"
    >
      {children}
    </button>
  );
}

function wrap(value, min, max) {
  const range = max - min + 1;
  return ((value - min + range) % range) + min;
}

export default function TimeSpinner({ value, onChange, format = "fr" }) {
  const t = useT();
  const parsed = parseAlarmTime(value) ?? { hours: 0, minutes: 0 };
  const is12 = format === "en";
  const displayHour = is12 ? parsed.hours % 12 || 12 : parsed.hours;
  const period = parsed.hours < 12 ? "AM" : "PM";
  const [hourDraft, setHourDraft] = useState(null);
  const [minuteDraft, setMinuteDraft] = useState(null);

  const setTime = (hours, minutes) => {
    onChange(formatStoredAlarmTime(hours, minutes));
  };

  const changeHour = (delta) => {
    if (is12) {
      const nextDisplay = wrap(displayHour + delta, 1, 12);
      const nextHours = period === "AM" ? nextDisplay % 12 : (nextDisplay % 12) + 12;
      setTime(nextHours, parsed.minutes);
      return;
    }
    setTime(wrap(parsed.hours + delta, 0, 23), parsed.minutes);
  };

  const changeMinute = (delta) => {
    setTime(parsed.hours, wrap(parsed.minutes + delta, 0, 59));
  };

  const togglePeriod = () => {
    setTime((parsed.hours + 12) % 24, parsed.minutes);
  };

  const updateHourInput = (raw) => {
    const digits = raw.replace(/\D/g, "").slice(0, 2);
    setHourDraft(digits);
    if (!digits) return;

    const number = Number(digits);
    if (is12) {
      if (number < 1 || number > 12) return;
      const nextHours = period === "AM" ? number % 12 : (number % 12) + 12;
      setTime(nextHours, parsed.minutes);
      return;
    }

    if (number > 23) return;
    setTime(number, parsed.minutes);
  };

  const updateMinuteInput = (raw) => {
    const digits = raw.replace(/\D/g, "").slice(0, 2);
    setMinuteDraft(digits);
    if (!digits) return;

    const number = Number(digits);
    if (number > 59) return;
    setTime(parsed.hours, number);
  };

  const hourText = hourDraft ?? String(displayHour).padStart(2, "0");
  const minuteText = minuteDraft ?? String(parsed.minutes).padStart(2, "0");

  return (
    <div
      data-testid="time-spinner"
      className="flex items-center justify-center gap-3 py-2"
      onWheel={(event) => {
        event.preventDefault();
        changeMinute(event.deltaY < 0 ? 1 : -1);
      }}
    >
      <div className="flex flex-col items-center">
        <SpinnerButton
          label={t("alarms.hourUp")}
          testId="alarm-hour-up"
          onStep={(delta = 1) => changeHour(delta)}
        >
          <ChevronUp size={22} aria-hidden="true" />
        </SpinnerButton>
        <input
          aria-label={t("alarms.time")}
          data-testid="alarm-hour-value"
          role="spinbutton"
          aria-valuemin={is12 ? 1 : 0}
          aria-valuemax={is12 ? 12 : 23}
          aria-valuenow={displayHour}
          inputMode="numeric"
          value={hourText}
          onFocus={() => setHourDraft("")}
          onBlur={() => setHourDraft(null)}
          onChange={(event) => updateHourInput(event.target.value)}
          className="tnum w-24 border-0 bg-transparent py-1 text-center text-5xl font-extralight text-text outline-none sm:text-6xl"
        />
        <SpinnerButton
          label={t("alarms.hourDown")}
          testId="alarm-hour-down"
          onStep={(delta = -1) => changeHour(delta)}
        >
          <ChevronDown size={22} aria-hidden="true" />
        </SpinnerButton>
      </div>

      <span className="pb-1 text-4xl font-extralight text-text-muted sm:text-5xl">:</span>

      <div className="flex flex-col items-center">
        <SpinnerButton
          label={t("alarms.minuteUp")}
          testId="alarm-minute-up"
          onStep={(delta = 1) => changeMinute(delta)}
        >
          <ChevronUp size={22} aria-hidden="true" />
        </SpinnerButton>
        <input
          aria-label={t("alarms.time")}
          data-testid="alarm-minute-value"
          role="spinbutton"
          aria-valuemin={0}
          aria-valuemax={59}
          aria-valuenow={parsed.minutes}
          inputMode="numeric"
          value={minuteText}
          onFocus={() => setMinuteDraft("")}
          onBlur={() => setMinuteDraft(null)}
          onChange={(event) => updateMinuteInput(event.target.value)}
          className="tnum w-24 border-0 bg-transparent py-1 text-center text-5xl font-extralight text-text outline-none sm:text-6xl"
        />
        <SpinnerButton
          label={t("alarms.minuteDown")}
          testId="alarm-minute-down"
          onStep={(delta = -1) => changeMinute(delta)}
        >
          <ChevronDown size={22} aria-hidden="true" />
        </SpinnerButton>
      </div>

      {is12 ? (
        <div className="flex flex-col items-center">
          <SpinnerButton
            label={t("alarms.period")}
            testId="alarm-period-up"
            onStep={togglePeriod}
          >
            <ChevronUp size={22} aria-hidden="true" />
          </SpinnerButton>
          <button
            type="button"
            data-testid="alarm-period-value"
            aria-label={t("alarms.period")}
            onClick={togglePeriod}
            className="w-16 py-2 text-lg font-semibold text-text-muted hover:text-text"
          >
            {period}
          </button>
          <SpinnerButton
            label={t("alarms.period")}
            testId="alarm-period-down"
            onStep={togglePeriod}
          >
            <ChevronDown size={22} aria-hidden="true" />
          </SpinnerButton>
        </div>
      ) : null}
    </div>
  );
}
