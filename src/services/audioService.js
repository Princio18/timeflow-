import { getMelodyUrl } from "../utils/melodies";

let audioElement = null;
let beepTimer = null;
let audioContext = null;

function clampVolume(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0.8;
  return Math.min(1, Math.max(0, number / 100));
}

function stopElement() {
  if (!audioElement) return;
  audioElement.pause();
  audioElement.removeAttribute("src");
  audioElement.load?.();
  audioElement = null;
}

function stopBeep() {
  if (beepTimer) {
    clearInterval(beepTimer);
    beepTimer = null;
  }
}

export function stop() {
  stopElement();
  stopBeep();
}

function ensureAudioContext() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioContext || audioContext.state === "closed") {
    audioContext = new Ctx();
  }
  return audioContext;
}

function unlockAudio() {
  const context = ensureAudioContext();
  if (!context) return;
  if (context.state === "suspended") context.resume().catch(() => {});

  const buffer = context.createBuffer(1, 1, 22050);
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  source.start(0);
}

if (typeof window !== "undefined") {
  window.addEventListener("pointerdown", unlockAudio, { once: true, passive: true, capture: true });
  window.addEventListener("keydown", unlockAudio, { once: true, capture: true });
}

function beep(volume) {
  const context = ensureAudioContext();
  if (!context) return;
  if (context.state === "suspended") context.resume().catch(() => {});

  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const level = Math.max(0.02, clampVolume(volume) * 0.25);

  oscillator.type = "sine";
  oscillator.frequency.value = 880;
  gain.gain.setValueAtTime(0.0001, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(level, context.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.38);

  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.4);
}

export function playBeep(volume = 80) {
  stop();
  beep(volume);
  beepTimer = setInterval(() => beep(volume), 1400);
}

export async function playMelody({ melodyId, volume = 80, loop = true } = {}) {
  stop();

  const url = getMelodyUrl(melodyId);
  if (!url) {
    playBeep(volume);
    return false;
  }

  audioElement = new Audio(url);
  audioElement.loop = loop;
  audioElement.volume = clampVolume(volume);

  try {
    await audioElement.play();
    return true;
  } catch {
    stopElement();
    playBeep(volume);
    return false;
  }
}

export function previewMelody({ melodyId, volume = 80 } = {}) {
  if (!melodyId) {
    playBeep(volume);
    return Promise.resolve(false);
  }

  return playMelody({ melodyId, volume, loop: false });
}

export async function requestNotificationPermission() {
  if (typeof window === "undefined" || !("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;

  try {
    const permission = await Notification.requestPermission();
    return permission === "granted";
  } catch {
    return false;
  }
}

export function showNotification(title, body) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;

  try {
    new Notification(title, { body });
  } catch {
    // Notification can fail in restricted contexts; ringing continues.
  }
}
