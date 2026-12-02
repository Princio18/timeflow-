import { AlarmClock, Clock, Timer, TimerReset } from "lucide-react";

export const routes = [
  {
    path: "/",
    Icon: Clock,
    labelKey: "nav.clock",
    titleKey: "nav.clock",
    descriptionKey: "pages.clock.description",
  },
  {
    path: "/alarms",
    Icon: AlarmClock,
    labelKey: "nav.alarms",
    titleKey: "nav.alarms",
    descriptionKey: "pages.alarms.description",
  },
  {
    path: "/timer",
    Icon: Timer,
    labelKey: "nav.timer",
    titleKey: "nav.timer",
    descriptionKey: "pages.timer.description",
  },
  {
    path: "/stopwatch",
    Icon: TimerReset,
    labelKey: "nav.stopwatch",
    titleKey: "nav.stopwatch",
    descriptionKey: "pages.stopwatch.description",
  },
];
