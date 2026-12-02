import { expect, test } from "@playwright/test";

const NAV_IDS = ["clock", "alarms", "timer", "stopwatch"];
const HEADINGS = {
  clock: "Horloge",
  alarms: "Alarme",
  timer: "Minuterie",
  stopwatch: "Chronomètre",
};

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("hero")).toBeVisible();
});

test("hero video is contained, muted, looping and not interactive", async ({ page }) => {
  const video = page.locator("video");
  await expect(video).toBeVisible();

  const state = await video.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      objectFit: style.objectFit,
      muted: element.muted,
      loop: element.loop,
      autoplay: element.autoplay,
      controls: element.controls,
      pointerEvents: style.pointerEvents,
    };
  });

  expect(state.objectFit).toBe("contain");
  expect(state.muted).toBe(true);
  expect(state.loop).toBe(true);
  expect(state.autoplay).toBe(true);
  expect(state.controls).toBe(false);
  expect(state.pointerEvents).toBe("none");
});

test("the beige backdrop fills the video stage and the overlay is at 70%", async ({ page }) => {
  const stage = await page.getByTestId("video-stage").boundingBox();
  const backdrop = await page.getByTestId("video-backdrop").boundingBox();

  expect(stage).not.toBeNull();
  expect(backdrop).not.toBeNull();
  expect(backdrop.width).toBeCloseTo(stage.width, 0);
  expect(backdrop.height).toBeCloseTo(stage.height, 0);

  const color = await page
    .getByTestId("video-backdrop")
    .evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(color).toBe("rgb(215, 181, 143)");

  const overlay = await page
    .locator(".video-overlay")
    .evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(overlay).toBe("rgba(0, 0, 0, 0.7)");
});

test("the four navigation buttons are half inside and half outside the video", async ({
  page,
}) => {
  const stage = await page.getByTestId("video-stage").boundingBox();
  expect(stage).not.toBeNull();

  for (const id of NAV_IDS) {
    const box = await page.getByTestId(`nav-${id}`).boundingBox();
    expect(box, id).not.toBeNull();
    const buttonMiddle = box.y + box.height / 2;
    expect(Math.abs(buttonMiddle - (stage.y + stage.height)), id).toBeLessThanOrEqual(2);
  }
});

test("the tagline uses Montserrat and Allura with an orange Clock word", async ({ page }) => {
  const top = page.getByTestId("hero-tagline-top");
  const bottom = page.getByTestId("hero-tagline-bottom");
  const clockWord = page.getByTestId("hero-clock-word");
  const toWord = page.getByTestId("hero-to-word");

  await expect(top).toHaveText("Welcome to the");
  await expect(bottom).toHaveText("World Wide Clock.");
  await expect(clockWord).toHaveText("Clock");
  await expect(toWord).toHaveText("to");

  const topFont = await top.evaluate((element) => getComputedStyle(element).fontFamily);
  const bottomFont = await bottom.evaluate((element) => getComputedStyle(element).fontFamily);
  expect(topFont).toContain("Montserrat");
  expect(bottomFont).toContain("Allura");

  const color = await clockWord.evaluate((element) => getComputedStyle(element).color);
  expect(color).toBe("rgb(252, 115, 3)");

  const toColor = await toWord.evaluate((element) => getComputedStyle(element).color);
  expect(toColor).toBe("rgb(252, 115, 3)");

  const topSize = await top.evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
  const bottomSize = await bottom.evaluate((element) =>
    parseFloat(getComputedStyle(element).fontSize),
  );
  expect(topSize).toBeGreaterThan(bottomSize);
});

test("the navbar uses the same watch mark as the favicon", async ({ page }) => {
  const mark = page.getByTestId("brand-mark");
  await expect(mark).toBeVisible();
  expect(await mark.evaluate((element) => element.tagName.toLowerCase())).toBe("svg");
  expect(await mark.locator("circle").count()).toBe(1);
  expect(await mark.locator("path").count()).toBe(1);
});

test("the sound button unmutes and mutes the video", async ({ page }) => {
  const video = page.locator("video");
  await expect(video).toHaveJSProperty("muted", true);

  await page.getByTestId("sound-toggle").click();
  await expect(video).toHaveJSProperty("muted", false);

  await page.getByTestId("sound-toggle").click();
  await expect(video).toHaveJSProperty("muted", true);
});

test("a single panel opens for the clicked button and Return goes back", async ({ page }) => {
  for (const id of NAV_IDS) {
    await expect(page.getByTestId("section-panel")).toHaveCount(0);

    await page.getByTestId(`nav-${id}`).click();
    await expect(page.getByTestId("section-panel")).toHaveCount(1);

    await page.waitForFunction(
      () => {
        const panel = document.querySelector('[data-testid="section-panel"]');
        if (!panel) return false;
        const top = panel.getBoundingClientRect().top;
        return top >= -1 && top < 140;
      },
      null,
      { timeout: 10_000 },
    );

    await expect(page.getByRole("heading", { name: HEADINGS[id] })).toBeVisible();
    for (const other of NAV_IDS.filter((value) => value !== id)) {
      await expect(page.getByRole("heading", { name: HEADINGS[other] })).toHaveCount(0);
    }
    await expect(page.getByTestId(`nav-${id}`)).toHaveAttribute("aria-pressed", "true");

    const returnButton = page.getByTestId("return-section");
    await returnButton.scrollIntoViewIfNeeded();
    await expect(returnButton).toBeVisible();
    await returnButton.click();

    await page.waitForFunction(
      () => {
        const hero = document.querySelector('[data-testid="hero"]');
        if (!hero) return false;
        const top = hero.getBoundingClientRect().top;
        return top >= -1 && top < 100;
      },
      null,
      { timeout: 10_000 },
    );

    await expect(page.getByTestId("section-panel")).toHaveCount(0);
    await expect(page.getByTestId(`nav-${id}`)).toHaveAttribute("aria-pressed", "false");
  }
});

test("the page hides the scrollbar and the orange section buttons", async ({ page }) => {
  const scrollbarWidth = await page.evaluate(() => getComputedStyle(document.body).scrollbarWidth);
  expect(scrollbarWidth).toBe("none");

  await expect(page.locator('[data-testid^="section-anchor-"]')).toHaveCount(0);

  for (const id of NAV_IDS) {
    await expect(page.getByTestId(`nav-${id}`)).toBeVisible();
  }
});

test("the header stays transparent while a section panel is open", async ({ page }) => {
  const header = page.locator("header");
  const background = () =>
    header.evaluate((element) => getComputedStyle(element).backgroundColor);

  expect(await background()).toBe("rgba(0, 0, 0, 0)");

  await page.getByTestId("nav-timer").click();
  await expect(page.getByTestId("section-panel")).toBeVisible();
  await page.waitForTimeout(800);
  expect(await background()).toBe("rgba(0, 0, 0, 0)");
});

test("the language button toggles fr/en without touching the time format", async ({ page }) => {
  await page.getByTestId("nav-clock").click();

  const clock = page.locator("p.tnum");
  await expect(clock).toHaveText(/^\d{2}:\d{2}:\d{2}$/);

  await page.getByRole("button", { name: "Changer de langue" }).click();

  await expect(page.getByTestId("nav-alarms")).toContainText("Alarms");
  await expect(page.getByRole("button", { name: "Switch language" })).toBeVisible();
  await expect(clock).toHaveText(/^\d{2}:\d{2}:\d{2}$/);

  await page.getByRole("button", { name: "Switch language" }).click();
  await expect(page.getByTestId("nav-alarms")).toContainText("Alarmes");
  await expect(clock).toHaveText(/^\d{2}:\d{2}:\d{2}$/);
});

test("the time format control keeps the language unchanged and persists", async ({ page }) => {
  await page.getByTestId("nav-clock").click();
  await page.getByRole("button", { name: "12 h AM/PM" }).click();

  await expect(page.locator("p.tnum")).toHaveText(/(AM|PM)/);
  await expect(page.getByTestId("nav-alarms")).toContainText("Alarmes");

  await page.reload();
  await page.getByTestId("nav-clock").click();
  await expect(page.locator("p.tnum")).toHaveText(/(AM|PM)/);
  await expect(page.getByTestId("nav-alarms")).toContainText("Alarmes");
});

test("the theme follows UTC by default and a manual choice persists", async ({ page }) => {
  const scheduled = await page.evaluate(() => {
    const hour = new Date().getUTCHours();
    return hour >= 7 && hour < 18 ? "light" : "dark";
  });

  await expect(page.locator("html")).toHaveAttribute("data-theme", scheduled);

  const manual = scheduled === "dark" ? "light" : "dark";
  const toggleName = scheduled === "dark" ? "Passer en thème clair" : "Passer en thème sombre";
  await page.getByRole("button", { name: toggleName }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", manual);

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", manual);
});

async function openAlarms(page) {
  await page.getByTestId("nav-alarms").click();
  await expect(page.getByTestId("alarms-heading")).toHaveText("Alarme");
}

async function createAlarm(page) {
  const target = new Date(Date.now() + 5 * 60 * 60 * 1000);
  const time = `${String(target.getHours()).padStart(2, "0")}:${String(
    target.getMinutes(),
  ).padStart(2, "0")}`;

  await page.getByTestId("alarm-add").click();
  await expect(page.getByTestId("alarm-panel")).toBeVisible();
  await page.getByTestId("alarm-hour-value").fill(time.slice(0, 2));
  await page.getByTestId("alarm-minute-value").fill(time.slice(3, 5));
  await page.getByTestId("alarm-repeat-row").click();
  await page.getByTestId("alarm-repeat-day-1").click();
  await page.getByTestId("alarm-repeat-row").click();
  await page.getByTestId("alarm-label-row").click();
  await page.getByTestId("alarm-label-input").fill("Réunion");
  await page.getByTestId("alarm-label-input").press("Enter");
  await page.getByTestId("alarm-melody-row").click();
  await expect(page.getByTestId("alarm-melody-picker")).toContainText("Carillon du matin");
  await page.getByTestId("alarm-melody-option-morning-bell.mp3").click();
  await page.getByTestId("alarm-melody-ok").click();
  await page.getByTestId("alarm-save").click();

  return time;
}

test("an alarm can be created, listed, toggled and persists", async ({ page }) => {
  await openAlarms(page);
  const time = await createAlarm(page);

  await expect(page.getByTestId("alarm-panel")).toHaveCount(0);

  const row = page.locator('[data-testid^="alarm-row-"]').first();
  await expect(row).toContainText(time);
  await expect(row).toContainText("Réunion, Tous les lundis");

  const toggle = page.locator('[data-testid^="alarm-toggle-"]').first();
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await expect(toggle).toHaveClass(/bg-success/);

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await expect(toggle).toHaveClass(/bg-switch-off/);

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "true");

  await page.reload();
  await openAlarms(page);
  await expect(page.locator('[data-testid^="alarm-row-"]').first()).toContainText(
    "Réunion, Tous les lundis",
  );
});

test("the alarm time spinner follows the 12-hour setting", async ({ page }) => {
  await page.getByTestId("nav-clock").click();
  await page.getByRole("button", { name: "12 h AM/PM" }).click();
  await openAlarms(page);

  await page.getByTestId("alarm-add").click();
  await expect(page.getByTestId("alarm-panel")).toBeVisible();
  await expect(page.getByTestId("alarm-period-value")).toBeVisible();
  await expect(page.getByTestId("alarm-period-value")).toHaveText(/AM|PM/);

  await page.getByTestId("alarm-hour-value").fill("12");
  await page.getByTestId("alarm-minute-value").fill("05");
  await page.getByTestId("alarm-minute-up").focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByTestId("alarm-minute-value")).toHaveValue("04");
  await page.getByTestId("alarm-period-value").click();

  await expect(page.getByTestId("alarm-hour-value")).toHaveValue("12");
  await expect(page.getByTestId("alarm-minute-value")).toHaveValue("04");
});

test("the ringing screen grays the app and Stop disables a one-time alarm", async ({ page }) => {
  await openAlarms(page);
  await page.getByTestId("alarm-dev-trigger").click();

  const ringing = page.getByTestId("alarm-ringing");
  await expect(ringing).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId("alarm-ringing-label")).toHaveText("Test");
  await expect(page.getByTestId("alarm-stop")).toBeFocused();
  await expect(page.getByTestId("alarm-stop")).toHaveText("Arrêter");

  const filter = await page.locator("#root").evaluate((element) => getComputedStyle(element).filter);
  expect(filter).toContain("grayscale");

  const backdrop = await ringing.evaluate((element) => getComputedStyle(element).backdropFilter);
  expect(backdrop).toContain("blur");
  expect(backdrop).toContain("grayscale");

  await page.getByTestId("alarm-stop").click();
  await expect(ringing).toHaveCount(0);

  const toggle = page.locator('[data-testid^="alarm-toggle-"]').first();
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await expect(toggle).toHaveClass(/bg-switch-off/);
});

test("an alarm is deleted immediately without a confirmation dialog", async ({ page }) => {
  await openAlarms(page);
  await createAlarm(page);
  await expect(page.getByTestId("alarm-panel")).toHaveCount(0);

  const row = page.locator('[data-testid^="alarm-row-"]').first();
  await expect(row).toHaveCount(1);

  let dialogSeen = false;
  page.on("dialog", async (dialog) => {
    dialogSeen = true;
    await dialog.dismiss();
  });

  await row.click();
  await expect(page.getByTestId("alarm-panel")).toBeVisible();
  await page.getByTestId("alarm-delete").click();

  await expect(page.getByTestId("alarm-panel")).toHaveCount(0);
  await expect(page.getByTestId("alarms-empty")).toBeVisible();
  await expect(row).toHaveCount(0);
  expect(dialogSeen).toBe(false);

  await page.reload();
  await openAlarms(page);
  await expect(page.getByTestId("alarms-empty")).toBeVisible();
});

