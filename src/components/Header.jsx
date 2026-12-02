import { Languages, Moon, Sun } from "lucide-react";
import { useApp } from "../contexts/AppContext";
import { useT } from "../i18n/useT";
import BrandMark from "./BrandMark";

export default function Header({ overHero = true }) {
  const t = useT();
  const { settings, toggleTheme, updateSetting } = useApp();
  const isDark = settings.theme === "dark";

  const toggleLanguage = () => {
    updateSetting("language", settings.language === "fr" ? "en" : "fr");
  };

  const buttonTone = overHero
    ? "border-white/30 bg-white/10 text-white hover:bg-white/20"
    : "border-border bg-surface/70 text-text-muted hover:bg-surface-2 hover:text-text";

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-transparent bg-transparent">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <a
          href="#top"
          aria-label={t("app.name")}
          className={`flex items-center gap-2 rounded-xl px-1 py-1 ${
            overHero ? "hero-text text-white" : "text-text"
          }`}
        >
          <BrandMark
            data-testid="brand-mark"
            className={`h-[22px] w-[22px] ${overHero ? "hero-icon" : ""}`}
          />
          <span className="text-sm font-semibold tracking-[0.22em]">TIMEFLOW</span>
        </a>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={t("header.toggleLanguage")}
            title={t("header.toggleLanguage")}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md active:scale-95 ${buttonTone}`}
          >
            <Languages size={19} className={overHero ? "hero-icon" : undefined} />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-pressed={!isDark}
            aria-label={t(isDark ? "header.switchToLight" : "header.switchToDark")}
            title={t(isDark ? "header.switchToLight" : "header.switchToDark")}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md active:scale-95 ${buttonTone}`}
          >
            {isDark ? (
              <Sun size={19} className={overHero ? "hero-icon" : undefined} />
            ) : (
              <Moon size={19} className={overHero ? "hero-icon" : undefined} />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
