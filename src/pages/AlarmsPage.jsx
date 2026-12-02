import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Plus, X } from "lucide-react";
import AlarmPanel from "../components/AlarmPanel";
import AlarmSwitch from "../components/AlarmSwitch";
import Card from "../components/Card";
import { useApp } from "../contexts/AppContext";
import { useT } from "../i18n/useT";
import { requestNotificationPermission } from "../services/audioService";
import { getAlarmSubtitle } from "../utils/alarmModel";
import { formatAlarmTime } from "../utils/timeFormat";

function AlarmRow({ alarm, onEdit, onToggle }) {
  const t = useT();
  const formatted = formatAlarmTime(alarm.time);
  const [clock, suffix] = formatted.split(" ");

  return (
    <div
      className={`flex items-center gap-4 border-b border-border/70 py-4 last:border-b-0 ${
        alarm.enabled ? "" : "opacity-45"
      }`}
    >
      <button
        type="button"
        data-testid={`alarm-row-${alarm.id}`}
        onClick={() => onEdit(alarm)}
        className="min-w-0 flex-1 text-left"
      >
        <p className="tnum text-[clamp(2.6rem,7vw,4.5rem)] font-extralight leading-none text-text">
          {clock}
          {suffix ? (
            <span className="ml-2 align-middle text-lg font-medium text-text-muted">{suffix}</span>
          ) : null}
        </p>
        <p className="mt-1 truncate text-sm text-text-muted">{getAlarmSubtitle(alarm, t)}</p>
      </button>

      <AlarmSwitch
        checked={alarm.enabled}
        onChange={(enabled) => onToggle(alarm, enabled)}
        label={t(alarm.enabled ? "alarms.disableAlarm" : "alarms.enableAlarm")}
        testId={`alarm-toggle-${alarm.id}`}
      />
    </div>
  );
}

export default function AlarmsPage() {
  const t = useT();
  const reduceMotion = useReducedMotion();
  const {
    alarms,
    settings,
    alarmError,
    clearAlarmError,
    createAlarm,
    updateAlarm,
    deleteAlarm,
    setAlarmEnabled,
    scheduleTestAlarm,
  } = useApp();
  const [panelOpen, setPanelOpen] = useState(false);
  const [editingAlarm, setEditingAlarm] = useState(null);

  const closePanel = () => {
    setPanelOpen(false);
    setEditingAlarm(null);
  };

  const openCreate = () => {
    setEditingAlarm(null);
    setPanelOpen(true);
  };

  const openEdit = (alarm) => {
    setEditingAlarm(alarm);
    setPanelOpen(true);
  };

  const handleSave = async (draft) => {
    if (editingAlarm) {
      await updateAlarm({ ...editingAlarm, ...draft });
    } else {
      await createAlarm(draft);
    }

    if (settings.notificationsEnabled) {
      requestNotificationPermission().catch(() => {});
    }
    closePanel();
  };

  const handleDelete = (alarm) => {
    void deleteAlarm(alarm.id);
    closePanel();
  };

  return (
    <Card className="mx-auto max-w-2xl">
      <div className="flex items-center gap-3">
        <h2 className="text-3xl font-semibold" data-testid="alarms-heading">
          {t("alarms.titleSingular")}
        </h2>
        <motion.button
          type="button"
          aria-label={t("alarms.add")}
          aria-expanded={panelOpen}
          data-testid="alarm-add"
          animate={{ rotate: panelOpen ? 45 : 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.2 }}
          onClick={() => (panelOpen ? closePanel() : openCreate())}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-accent/40 bg-accent/10 text-accent hover:bg-accent/20 active:scale-95"
        >
          <Plus size={20} aria-hidden="true" />
        </motion.button>
      </div>

      <p className="mt-2 text-text-muted">{t("alarms.description")}</p>

      {alarmError ? (
        <div
          role="alert"
          data-testid="alarms-error"
          className="mt-4 flex items-start gap-3 rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          <p className="flex-1">{alarmError}</p>
          <button
            type="button"
            aria-label={t("common.close")}
            onClick={clearAlarmError}
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full hover:bg-danger/20"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <AnimatePresence initial={false}>
        {panelOpen ? (
          <motion.div
            key={editingAlarm?.id ?? "new"}
            initial={reduceMotion ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: reduceMotion ? 0 : 0.2, ease: "easeOut" }}
          >
            <AlarmPanel
              alarm={editingAlarm}
              volume={settings.defaultVolume}
              timeFormat={settings.timeFormat}
              onSave={handleSave}
              onCancel={closePanel}
              onDelete={handleDelete}
            />
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="mt-6">
        {alarms.length === 0 ? (
          <p className="py-8 text-center text-sm text-text-muted" data-testid="alarms-empty">
            {t("alarms.empty")}
          </p>
        ) : (
          alarms.map((alarm) => (
            <AlarmRow
              key={alarm.id}
              alarm={alarm}
              onEdit={openEdit}
              onToggle={(item, enabled) => setAlarmEnabled(item.id, enabled)}
            />
          ))
        )}
      </div>

      {import.meta.env.DEV ? (
        <button
          type="button"
          data-testid="alarm-dev-trigger"
          onClick={() => scheduleTestAlarm()}
          className="mt-6 w-full rounded-full border border-dashed border-border px-4 py-2 text-xs font-medium text-text-muted hover:bg-surface-2"
        >
          {t("alarms.devTrigger")}
        </button>
      ) : null}
    </Card>
  );
}
