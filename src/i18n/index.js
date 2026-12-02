import fr from "./fr";
import en from "./en";

export const dictionaries = { fr, en };

let currentLanguage = "fr";
const listeners = new Set();

export function getLanguage() {
  return currentLanguage;
}

export function setLanguage(language) {
  const next = language === "en" ? "en" : "fr";
  if (next === currentLanguage) return;
  currentLanguage = next;
  listeners.forEach((listener) => listener());
}

export function subscribeLanguage(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function translate(language, key, variables) {
  const dictionary = language === "en" ? en : fr;
  const value = key.split(".").reduce(
    (node, part) => (node && typeof node === "object" ? node[part] : undefined),
    dictionary,
  );
  const template = typeof value === "string" ? value : key;

  if (!variables) return template;

  return template.replace(/\{(\w+)\}/g, (match, name) =>
    name in variables ? String(variables[name]) : match,
  );
}
