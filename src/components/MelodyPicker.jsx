import { useEffect, useState } from "react";
import { ChevronDown, Check, Play, Square } from "lucide-react";
import { useT } from "../i18n/useT";
import { getMelodyCatalog } from "../utils/melodies";
import { previewMelody, stop } from "../services/audioService";

export default function MelodyPicker({ value, onChange, volume = 80 }) {
  const t = useT();
  const melodies = getMelodyCatalog(t);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(value ?? null);
  const [playing, setPlaying] = useState(false);

  const selectedMelody = melodies.find((melody) => melody.id === selected);

  useEffect(() => stop, []);

  const close = (keep) => {
    stop();
    setPlaying(false);
    if (keep) onChange(selected);
    setOpen(false);
  };

  const togglePreview = () => {
    if (playing) {
      stop();
      setPlaying(false);
      return;
    }

    setPlaying(true);
    previewMelody({ melodyId: selected, volume });
  };

  return (
    <div>
      <button
        type="button"
        data-testid="alarm-melody-row"
        aria-expanded={open}
        onClick={() => {
          setSelected(value ?? null);
          setOpen((current) => !current);
        }}
        className="flex min-h-14 w-full items-center justify-between gap-4 py-3 text-left"
      >
        <span className="text-sm font-medium text-text">{t("alarms.melody")}</span>
        <span className="flex items-center gap-2 text-sm text-text-muted">
          {selectedMelody?.name ?? t("alarms.melodyNone")}
          <ChevronDown
            size={18}
            aria-hidden="true"
            className={`transition-transform ${open ? "rotate-180" : ""}`}
          />
        </span>
      </button>

      {open ? (
        <div className="pb-4" data-testid="alarm-melody-picker">
          <div className="overflow-hidden rounded-xl border border-border">
            <button
              type="button"
              data-testid="alarm-melody-option-none"
              onClick={() => setSelected(null)}
              className={`flex w-full items-center justify-between px-4 py-3 text-left text-sm ${
                selected === null ? "bg-surface-2 font-semibold" : ""
              }`}
            >
              <span>{t("alarms.melodyNone")}</span>
            </button>

            {melodies.length === 0 ? (
              <p className="border-t border-border/70 px-4 py-3 text-sm text-text-muted">
                {t("alarms.melodyEmpty")}
              </p>
            ) : (
              melodies.map((melody) => (
                <button
                  key={melody.id}
                  type="button"
                  data-testid={`alarm-melody-option-${melody.id}`}
                  onClick={() => setSelected(melody.id)}
                  className={`flex w-full items-center justify-between border-t border-border/70 px-4 py-3 text-left text-sm ${
                    selected === melody.id ? "bg-surface-2 font-semibold" : ""
                  }`}
                >
                  <span>{melody.name}</span>
                  {selected === melody.id ? <Check size={16} aria-hidden="true" /> : null}
                </button>
              ))
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {selected ? (
              <button
                type="button"
                data-testid="alarm-melody-preview"
                aria-label={t(playing ? "alarms.melodyStopPreview" : "alarms.melodyPreview")}
                onClick={togglePreview}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface-2 text-text"
              >
                {playing ? (
                  <Square size={15} aria-hidden="true" />
                ) : (
                  <Play size={15} aria-hidden="true" />
                )}
              </button>
            ) : null}

            <button
              type="button"
              data-testid="alarm-melody-cancel"
              onClick={() => close(false)}
              className="ml-auto rounded-full border border-border px-4 py-2 text-sm font-medium text-text-muted"
            >
              {t("common.cancel")}
            </button>
            <button
              type="button"
              data-testid="alarm-melody-ok"
              onClick={() => close(true)}
              className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-on-accent"
            >
              {t("alarms.melodyOk")}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
