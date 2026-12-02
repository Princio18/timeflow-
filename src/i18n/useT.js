import { useCallback, useSyncExternalStore } from "react";
import { getLanguage, subscribeLanguage, translate } from "./index";

export function useT() {
  const language = useSyncExternalStore(subscribeLanguage, getLanguage);
  return useCallback((key, variables) => translate(language, key, variables), [language]);
}
