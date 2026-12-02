import { useSyncExternalStore } from "react";
import { getCurrentTime, subscribeSecond } from "../services/tickerService";

export function useClock() {
  return useSyncExternalStore(subscribeSecond, getCurrentTime, getCurrentTime);
}
