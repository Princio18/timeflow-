import Card from "../components/Card";
import { useApp } from "../contexts/AppContext";
import { useClock } from "../hooks/useClock";
import { useT } from "../i18n/useT";
import { formatDate, formatTime } from "../utils/timeFormat";

const FORMATS = [
  { value: "fr", labelKey: "clock.format24" },
  { value: "en", labelKey: "clock.format12" },
];

export default function ClockPage() {
  const t = useT();
  const { settings, updateSetting } = useApp();
  const now = useClock();

  return (
    <Card className="mx-auto max-w-2xl">
      <h2 className="text-2xl font-semibold">{t("nav.clock")}</h2>
      <p className="mt-2 text-text-muted">{t("pages.clock.description")}</p>

      <div className="mt-8 flex flex-col items-center gap-3 text-center">
        <p className="tnum text-5xl font-semibold text-accent sm:text-6xl">
          {formatTime(now, { withSeconds: settings.showSeconds })}
        </p>
        <p className="text-lg text-text-muted">{formatDate(now)}</p>
      </div>

      <div className="mt-8 flex flex-col items-center gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-text-muted">
          {t("clock.timeFormat")}
        </span>
        <div
          role="group"
          aria-label={t("clock.timeFormat")}
          className="inline-flex rounded-full border border-border bg-surface-2 p-1"
        >
          {FORMATS.map(({ value, labelKey }) => {
            const active = settings.timeFormat === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                onClick={() => updateSetting("timeFormat", value)}
                className={`rounded-full px-4 py-2 text-sm font-semibold ${
                  active ? "bg-accent text-on-accent" : "text-text-muted hover:text-text"
                }`}
              >
                {t(labelKey)}
              </button>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
