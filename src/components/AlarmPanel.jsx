import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useT } from "../i18n/useT";
import { useClock } from "../hooks/useClock";
import { formatNextAlarmText, formatStoredAlarmTime } from "../utils/alarmTime";
import MelodyPicker from "./MelodyPicker";
import RepeatPicker from "./RepeatPicker";
import TimeSpinner from "./TimeSpinner";

function currentTimeValue() {
  const now = new Date();
  return formatStoredAlarmTime(now.getHours(), now.getMinutes());
}

export default function AlarmPanel({
  alarm,
  volume,
  timeFormat,
  onSave,
  onCancel,
  onDelete,
}) {
  const t = useT();
  const now = useClock();
  const [draft, setDraft] = useState(() => ({
    time: alarm?.time ?? currentTimeValue(),
    repeatDays: alarm?.repeatDays ?? [],
    label: alarm?.label ?? "",
    melodyId: alarm?.melodyId ?? null,
  }));
  const [editingLabel, setEditingLabel] = useState(false);
  const [labelDraft, setLabelDraft] = useState(draft.label);

  const update = (key, value) => setDraft((current) => ({ ...current, [key]: value }));

  const commitLabel = () => {
    update("label", labelDraft.trim().slice(0, 60));
    setEditingLabel(false);
  };

  const cancelLabel = () => {
    setLabelDraft(draft.label);
    setEditingLabel(false);
  };

  return (
    <section
      data-testid="alarm-panel"
      className="mt-5 rounded-2xl border border-border bg-surface p-5 shadow-lg"
    >
      <div className="text-center">
        <TimeSpinner
          value={draft.time}
          onChange={(time) => update("time", time)}
          format={timeFormat}
        />
      </div>

      <p className="mt-1 text-center text-sm text-text-muted" data-testid="alarm-next-text">
        {formatNextAlarmText(draft, now, t)}
      </p>

      <div className="mt-6">
        <RepeatPicker value={draft.repeatDays} onChange={(days) => update("repeatDays", days)} />
      </div>

      <div className="border-b border-border/70">
        {editingLabel ? (
          <div className="flex min-h-14 items-center gap-3 py-2">
            <span className="shrink-0 text-sm font-medium text-text">{t("alarms.label")}</span>
            <input
              autoFocus
              data-testid="alarm-label-input"
              value={labelDraft}
              maxLength={60}
              placeholder={t("alarms.labelPlaceholder")}
              onChange={(event) => setLabelDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") commitLabel();
                if (event.key === "Escape") cancelLabel();
              }}
              onBlur={commitLabel}
              className="min-w-0 flex-1 border-0 bg-transparent text-right text-sm text-text outline-none placeholder:text-text-muted"
            />
          </div>
        ) : (
          <button
            type="button"
            data-testid="alarm-label-row"
            onClick={() => {
              setLabelDraft(draft.label);
              setEditingLabel(true);
            }}
            className="flex min-h-14 w-full items-center justify-between gap-4 py-3 text-left"
          >
            <span className="text-sm font-medium text-text">{t("alarms.label")}</span>
            <span
              data-testid="alarm-label-value"
              className={`truncate text-sm ${draft.label ? "text-text-muted" : "text-text-disabled"}`}
            >
              {draft.label || t("alarms.labelPlaceholder")}
            </span>
          </button>
        )}
      </div>

      <MelodyPicker
        value={draft.melodyId}
        volume={volume}
        onChange={(melodyId) => update("melodyId", melodyId)}
      />

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          data-testid="alarm-save"
          onClick={() => onSave(draft)}
          className="h-11 rounded-full bg-accent px-6 text-sm font-semibold text-on-accent active:scale-95"
        >
          {t("common.save")}
        </button>
        <button
          type="button"
          data-testid="alarm-cancel"
          onClick={onCancel}
          className="h-11 rounded-full border border-border px-6 text-sm font-semibold text-text hover:bg-surface-2 active:scale-95"
        >
          {t("common.cancel")}
        </button>
        {alarm ? (
          <button
            type="button"
            data-testid="alarm-delete"
            onClick={() => onDelete(alarm)}
            className="ml-auto inline-flex h-11 items-center gap-2 rounded-full border border-danger/60 px-5 text-sm font-semibold text-danger hover:bg-danger/10 active:scale-95"
          >
            <Trash2 size={17} aria-hidden="true" />
            {t("alarms.deleteAlarm")}
          </button>
        ) : null}
      </div>
    </section>
  );
}
