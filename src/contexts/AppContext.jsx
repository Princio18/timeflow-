import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getSettings, saveSettings } from "../db/database";
import { setLanguage } from "../i18n";
import {
  clearAlarmError,
  createAlarmRecord,
  deleteAlarmById,
  dismissRingingAlarm,
  getAlarmState,
  initAlarmService,
  scheduleTestAlarm,
  setAlarmEnabled,
  setAlarmServiceSettings,
  subscribeAlarmState,
  updateAlarmRecord,
} from "../services/alarmService";
import { applyTheme } from "../services/themeService";
import { setTimeFormat } from "../utils/timeFormat";
import { DEFAULT_SETTINGS, mergeSettings } from "../utils/settings";
import {
  getNextThemeBoundary,
  getScheduledTheme,
  isThemeOverrideActive,
} from "../utils/themeSchedule";

const AppContext = createContext(null);

function initialSettings() {
  return { ...DEFAULT_SETTINGS, theme: getScheduledTheme() };
}

export function AppProvider({ children }) {
  const [settings, setSettings] = useState(initialSettings);
  const [ready, setReady] = useState(false);
  const [alarmState, setAlarmState] = useState(getAlarmState);

  useEffect(() => {
    initAlarmService().catch(() => {});
    return subscribeAlarmState(setAlarmState);
  }, []);

  useEffect(() => {
    let active = true;

    getSettings()
      .catch(() => null)
      .then((stored) => {
        if (!active) return;
        const merged = mergeSettings(stored);
        const now = new Date();
        const overrideActive = isThemeOverrideActive(merged, now);

        setSettings({
          ...merged,
          theme: overrideActive ? merged.themeOverride : getScheduledTheme(now),
          themeOverride: overrideActive ? merged.themeOverride : null,
          themeOverrideUntil: overrideActive ? merged.themeOverrideUntil : 0,
        });
        setReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const syncTheme = useCallback(() => {
    setSettings((current) => {
      const now = new Date();
      const scheduled = getScheduledTheme(now);

      if (isThemeOverrideActive(current, now)) {
        return current.theme === current.themeOverride
          ? current
          : { ...current, theme: current.themeOverride };
      }

      if (current.themeOverride || current.themeOverrideUntil || current.theme !== scheduled) {
        return {
          ...current,
          theme: scheduled,
          themeOverride: null,
          themeOverrideUntil: 0,
        };
      }

      return current;
    });
  }, []);

  useEffect(() => {
    syncTheme();

    const interval = setInterval(syncTheme, 30_000);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") syncTheme();
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [syncTheme]);

  useEffect(() => {
    const boundary = getNextThemeBoundary(new Date());
    const delay = Math.max(1_000, boundary.getTime() - Date.now() + 500);
    const timer = setTimeout(syncTheme, delay);

    return () => clearTimeout(timer);
  }, [settings.theme, settings.themeOverrideUntil, syncTheme]);

  useEffect(() => {
    applyTheme(settings.theme);
    setTimeFormat(settings.timeFormat);
    setLanguage(settings.language);
  }, [settings.theme, settings.timeFormat, settings.language]);

  useEffect(() => {
    setAlarmServiceSettings(settings);
  }, [settings.defaultVolume, settings.notificationsEnabled]);

  useEffect(() => {
    if (!ready) return;
    saveSettings(settings).catch(() => {});
  }, [settings, ready]);

  const updateSetting = useCallback((key, value) => {
    setSettings((current) => ({ ...current, [key]: value }));
  }, []);

  const toggleTheme = useCallback(() => {
    setSettings((current) => {
      const now = new Date();
      const next = current.theme === "dark" ? "light" : "dark";

      return {
        ...current,
        theme: next,
        themeOverride: next,
        themeOverrideUntil: getNextThemeBoundary(now).getTime(),
      };
    });
  }, []);

  const value = useMemo(
    () => ({
      settings,
      ready,
      updateSetting,
      toggleTheme,
      alarms: alarmState.alarms,
      alarmHistory: alarmState.history,
      alarmsReady: alarmState.ready,
      alarmError: alarmState.error,
      clearAlarmError,
      ringingAlarm:
        alarmState.alarms.find((alarm) => alarm.id === alarmState.ringingAlarmId) ?? null,
      createAlarm: createAlarmRecord,
      updateAlarm: updateAlarmRecord,
      deleteAlarm: deleteAlarmById,
      setAlarmEnabled,
      dismissRingingAlarm,
      scheduleTestAlarm,
    }),
    [settings, ready, updateSetting, toggleTheme, alarmState],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used inside AppProvider");
  return context;
}
