import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUp, Volume2, VolumeX } from "lucide-react";
import { routes } from "../data/routes";
import { useT } from "../i18n/useT";
import AlarmsPage from "../pages/AlarmsPage";
import ClockPage from "../pages/ClockPage";
import StopwatchPage from "../pages/StopwatchPage";
import TimerPage from "../pages/TimerPage";
import AlarmRinging from "./AlarmRinging";
import BackgroundVideo from "./BackgroundVideo";
import Header from "./Header";

const PAGES_BY_PATH = {
  "/": ClockPage,
  "/alarms": AlarmsPage,
  "/timer": TimerPage,
  "/stopwatch": StopwatchPage,
};

function sectionIdFor(path) {
  return path === "/" ? "clock" : path.slice(1);
}

export default function MainLayout() {
  const t = useT();
  const reduceMotion = useReducedMotion();
  const heroRef = useRef(null);
  const videoRef = useRef(null);
  const panelRef = useRef(null);
  const [soundOn, setSoundOn] = useState(false);
  const [activeSection, setActiveSection] = useState(null);
  const [overHero, setOverHero] = useState(true);

  useEffect(() => {
    const onScroll = () => {
      const heroHeight = heroRef.current?.offsetHeight ?? window.innerHeight;
      setOverHero(window.scrollY < heroHeight - 80);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToSection = useCallback((path) => {
    setActiveSection(sectionIdFor(path));
  }, []);

  useEffect(() => {
    if (!activeSection) return;

    panelRef.current?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
  }, [activeSection, reduceMotion]);

  const returnToHero = useCallback(() => {
    const hero = heroRef.current;
    if (!hero || reduceMotion) {
      setActiveSection(null);
      hero?.scrollIntoView({ behavior: "auto", block: "start" });
      return;
    }

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      window.removeEventListener("scrollend", finish);
      window.clearTimeout(fallback);
      setActiveSection(null);
    };
    const fallback = window.setTimeout(finish, 1200);

    window.addEventListener("scrollend", finish, { once: true });
    hero.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [reduceMotion]);

  const toggleSound = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;

    if (soundOn) {
      video.muted = true;
      setSoundOn(false);
      return;
    }

    video.muted = false;
    try {
      await video.play();
      setSoundOn(true);
    } catch {
      video.muted = true;
      setSoundOn(false);
    }
  }, [soundOn]);

  const activeRoute = activeSection
    ? routes.find(({ path }) => sectionIdFor(path) === activeSection)
    : null;
  const ActivePage = activeRoute ? PAGES_BY_PATH[activeRoute.path] : null;

  return (
    <div id="top" className="min-h-screen bg-bg text-text">
      <AlarmRinging />
      <Header overHero={overHero} />

      <section
        ref={heroRef}
        data-testid="hero"
        className="relative z-10 h-[calc(100svh-40px)] min-h-[560px] w-full"
      >
        <div
          data-testid="video-stage"
          className="relative mx-auto w-full"
          style={{ height: "min(100%, calc(100vw * 900 / 1344))" }}
        >
          <div
            data-testid="video-backdrop"
            className="absolute inset-0 bg-video-backdrop"
          />

          <div className="absolute inset-0 overflow-hidden">
            <BackgroundVideo videoRef={videoRef} />
            <div className="video-overlay absolute inset-0" />
          </div>

          <div className="absolute inset-x-0 top-20 z-10 flex justify-center px-4 pt-[15px]">
            <div className="p-3 text-center">
              <motion.p
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.6, ease: "easeOut" }}
                className="font-montserrat font-semibold text-white"
                data-testid="hero-tagline-top"
                style={{ fontSize: "clamp(3rem, 9vw, 8rem)", lineHeight: 1 }}
              >
                Welcome{" "}
                <span className="text-brand-clock" data-testid="hero-to-word">
                  to
                </span>{" "}
                the
              </motion.p>
              <motion.p
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reduceMotion ? 0 : 0.6,
                  delay: reduceMotion ? 0 : 0.12,
                  ease: "easeOut",
                }}
                className="font-allura text-white"
                data-testid="hero-tagline-bottom"
                style={{ fontSize: "clamp(2rem, 5vw, 4.5rem)", lineHeight: 1 }}
              >
                World Wide{" "}
                <span className="text-brand-clock" data-testid="hero-clock-word">
                  Clock
                </span>
                .
              </motion.p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={soundOn}
            aria-label={t(soundOn ? "header.disableSound" : "header.enableSound")}
            title={t(soundOn ? "header.disableSound" : "header.enableSound")}
            data-testid="sound-toggle"
            className="absolute right-4 top-20 z-30 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-black/25 text-white backdrop-blur-md hover:bg-white/20 active:scale-95"
          >
            {soundOn ? (
              <Volume2 size={19} className="hero-icon" aria-hidden="true" />
            ) : (
              <VolumeX size={19} className="hero-icon" aria-hidden="true" />
            )}
          </button>

          <nav
            aria-label={t("nav.title")}
            className="absolute inset-x-0 bottom-0 z-20 translate-y-1/2 px-3"
          >
            <div className="mx-auto flex w-full max-w-3xl items-center justify-center gap-2 sm:gap-3">
              {routes.map(({ path, Icon, labelKey }) => {
                const id = sectionIdFor(path);
                const active = activeSection === id;

                return (
                  <button
                    key={path}
                    type="button"
                    onClick={() => scrollToSection(path)}
                    aria-label={t(labelKey)}
                    aria-pressed={active}
                    data-testid={`nav-${id}`}
                    className={`flex h-[52px] w-14 shrink-0 items-center justify-center gap-2 rounded-full border text-sm font-semibold backdrop-blur-xl active:scale-95 min-[480px]:w-40 ${
                      active
                        ? "border-brand-clock bg-brand-clock text-on-accent"
                        : "border-white/30 bg-white/10 text-white hover:bg-white/20"
                    }`}
                  >
                    <Icon size={19} aria-hidden="true" />
                    <span className="hidden min-[480px]:inline">{t(labelKey)}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      </section>

      {activeSection && (
        <section
          ref={panelRef}
          id="section-panel"
          data-testid="section-panel"
          className="min-h-[100svh] scroll-mt-20 border-t border-border/40 px-4 py-16 sm:px-6"
        >
          <div className="mx-auto flex w-full max-w-5xl flex-col">
            <ActivePage />

            <div className="mt-[61px] flex justify-center">
              <button
                type="button"
                onClick={returnToHero}
                data-testid="return-section"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-surface px-6 text-sm font-semibold text-text hover:bg-surface-2 active:scale-95"
              >
                <ArrowUp size={18} aria-hidden="true" />
                <span>{t("section.return")}</span>
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
