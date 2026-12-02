import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useT } from "../i18n/useT";
import { normalizeRepeatDays, summarizeRepeatDays } from "../utils/alarmRepeat";

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

export default function RepeatPicker({ value, onChange }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const days = normalizeRepeatDays(value);
  const allSelected = days.length === 7;

  const toggleDay = (day) => {
    const next = days.includes(day) ? days.filter((item) => item !== day) : [...days, day];
    onChange(normalizeRepeatDays(next));
  };

  return (
    <div className="border-b border-border/70">
      <button
        type="button"
        data-testid="alarm-repeat-row"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="flex min-h-14 w-full items-center justify-between gap-4 py-3 text-left"
      >
        <span className="text-sm font-medium text-text">{t("alarms.repeat")}</span>
        <span className="flex items-center gap-2 text-sm text-text-muted">
          {summarizeRepeatDays(days, t)}
          <ChevronDown
            size={18}
            aria-hidden="true"
            className={`transition-transform ${open ? "rotate-180" : ""}`}
          />
        </span>
      </button>

      {open ? (
        <div className="pb-4" data-testid="alarm-repeat-picker">
          <div className="flex flex-wrap gap-2">
            {DAY_ORDER.map((day) => {
              const active = days.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={active}
                  data-testid={`alarm-repeat-day-${day}`}
                  onClick={() => toggleDay(day)}
                  className={`h-10 min-w-12 rounded-full border px-3 text-sm font-medium transition-colors ${
                    active
                      ? "border-success bg-success text-on-accent"
                      : "border-border bg-surface-2 text-text-muted"
                  }`}
                >
                  {t(`alarms.days.${DAY_KEYS[day]}`)}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            data-testid="alarm-repeat-all"
            onClick={() => onChange(allSelected ? [] : [0, 1, 2, 3, 4, 5, 6])}
            className="mt-3 text-sm font-semibold text-accent"
          >
            {t("alarms.repeatEveryDay")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
