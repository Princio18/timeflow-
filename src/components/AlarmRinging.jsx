import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AlarmClock } from "lucide-react";
import { useApp } from "../contexts/AppContext";
import { useT } from "../i18n/useT";
import { formatAlarmTime } from "../utils/timeFormat";

export default function AlarmRinging() {
  const t = useT();
  const { ringingAlarm, dismissRingingAlarm } = useApp();
  const stopRef = useRef(null);

  useEffect(() => {
    if (!ringingAlarm) return undefined;

    document.documentElement.dataset.alarmRinging = "true";
    stopRef.current?.focus();

    const keepFocus = (event) => {
      if (event.key === "Tab") {
        event.preventDefault();
        stopRef.current?.focus();
      }
      if (
        (event.key === "Enter" || event.key === " ") &&
        document.activeElement !== stopRef.current
      ) {
        event.preventDefault();
        stopRef.current?.click();
      }
    };

    window.addEventListener("keydown", keepFocus);
    return () => {
      delete document.documentElement.dataset.alarmRinging;
      window.removeEventListener("keydown", keepFocus);
    };
  }, [ringingAlarm]);

  if (!ringingAlarm) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-live="assertive"
      data-testid="alarm-ringing"
      className="alarm-ringing-overlay fixed inset-0 z-[100] flex items-center justify-center px-5 py-8 text-on-alarm"
    >
      <div className="flex w-full max-w-3xl flex-col items-center text-center">
        <div className="flex items-center gap-2 text-sm font-medium uppercase tracking-[0.2em] text-on-alarm/70">
          <AlarmClock size={20} aria-hidden="true" />
          <span>{t("alarms.titleSingular")}</span>
        </div>

        <p
          data-testid="alarm-ringing-time"
          className="tnum mt-6 font-semibold leading-none"
          style={{ fontSize: "clamp(4rem, 18vw, 11rem)" }}
        >
          {formatAlarmTime(ringingAlarm.time)}
        </p>

        {ringingAlarm.label ? (
          <p data-testid="alarm-ringing-label" className="mt-2 text-2xl text-on-alarm/85 sm:text-3xl">
            {ringingAlarm.label}
          </p>
        ) : null}

        <button
          ref={stopRef}
          type="button"
          data-testid="alarm-stop"
          onClick={() => dismissRingingAlarm()}
          className="mt-16 h-16 w-full max-w-[640px] rounded-full bg-accent-alarm text-xl font-bold text-on-alarm shadow-2xl active:scale-[0.99]"
        >
          {t("alarms.dismiss")}
        </button>
      </div>
    </div>,
    document.body,
  );
}
