const secondListeners = new Set();
const frameListeners = new Set();

let currentTime = new Date();
let secondTimer = null;
let frameHandle = null;
let visibilityBound = false;

function publishSecond() {
  currentTime = new Date();
  secondListeners.forEach((listener) => listener(currentTime));
}

function scheduleSecond() {
  const delay = 1000 - (Date.now() % 1000) + 2;
  secondTimer = setTimeout(() => {
    publishSecond();
    scheduleSecond();
  }, delay);
}

function startSecondTimer() {
  if (secondTimer !== null) return;
  publishSecond();
  scheduleSecond();
}

function stopSecondTimer() {
  if (secondTimer === null) return;
  clearTimeout(secondTimer);
  secondTimer = null;
}

function canUseFrame() {
  return typeof requestAnimationFrame === "function" && typeof cancelAnimationFrame === "function";
}

function frameLoop(timestamp) {
  frameListeners.forEach((listener) => listener(timestamp));
  frameHandle = requestAnimationFrame(frameLoop);
}

function startFrameLoop() {
  if (!canUseFrame() || frameHandle !== null) return;
  if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
  frameHandle = requestAnimationFrame(frameLoop);
}

function stopFrameLoop() {
  if (frameHandle !== null && canUseFrame()) cancelAnimationFrame(frameHandle);
  frameHandle = null;
}

function handleVisibilityChange() {
  if (typeof document === "undefined") return;

  if (document.visibilityState === "visible") {
    if (secondListeners.size > 0) publishSecond();
    if (frameListeners.size > 0) startFrameLoop();
  } else {
    stopFrameLoop();
  }
}

function bindVisibility() {
  if (visibilityBound || typeof document === "undefined") return;
  document.addEventListener("visibilitychange", handleVisibilityChange);
  visibilityBound = true;
}

export function getCurrentTime() {
  return currentTime;
}

export function subscribeSecond(listener) {
  secondListeners.add(listener);
  bindVisibility();
  if (secondListeners.size === 1) startSecondTimer();

  return () => {
    secondListeners.delete(listener);
    if (secondListeners.size === 0) stopSecondTimer();
  };
}

export function subscribeFrame(listener) {
  frameListeners.add(listener);
  bindVisibility();
  if (frameListeners.size === 1) startFrameLoop();

  return () => {
    frameListeners.delete(listener);
    if (frameListeners.size === 0) stopFrameLoop();
  };
}
