import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const baseUrl = process.env.TLTTBU_SMOKE_BASE_URL ?? "http://127.0.0.1:3000";
const outputDir = process.env.PROFILE_EDITOR_SCREENSHOT_DIR ?? "/tmp/tlttbu-responsive";

// Common CSS viewport sizes, covering compact through large phones, tablets
// in both orientations, and common laptop/desktop resolutions.
const viewports = [
  [360, 800, "phone-compact"],
  [375, 812, "phone-standard"],
  [390, 844, "phone-large"],
  [414, 896, "phone-xl"],
  [768, 1024, "tablet-portrait"],
  [810, 1080, "ipad-portrait"],
  [834, 1194, "tablet-large-portrait"],
  [1024, 768, "tablet-landscape"],
  [1024, 1366, "tablet-pro-portrait"],
  [1180, 820, "tablet-pro-landscape"],
  [1280, 720, "pc-hd"],
  [1366, 768, "pc-common"],
  [1440, 900, "pc-large"],
  [1920, 1080, "pc-full-hd"],
].map(([width, height, name]) => ({ width, height, name }));

// Every registered top-level route, including the editor/studio, activity,
// communication, discovery, preview, and dynamic public-profile surfaces.
const routes = [
  "/", "/features", "/people", "/messages", "/messages-preview", "/login",
  "/romantic", "/friendship", "/keeps", "/bonus-game", "/jar", "/studio",
  "/desk", "/discover", "/play", "/preview", "/showcase",
  "/u/responsive-smoke-test",
];

await mkdir(outputDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
const failures = [];
let checks = 0;

try {
  for (const viewport of viewports) {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: 1,
      isMobile: viewport.width < 600,
      hasTouch: viewport.width < 600 || (viewport.width >= 768 && viewport.width <= 1180),
    });
    const page = await context.newPage();
    for (const route of routes) {
      const errors = [];
      const onPageError = error => errors.push(error.message);
      page.on("pageerror", onPageError);
      try {
        const response = await page.goto(`${baseUrl}${route}`, {
          waitUntil: "domcontentloaded",
          timeout: 30000,
        });
        await page.waitForTimeout(500);
        const state = await page.evaluate(() => ({
          width: window.innerWidth,
          documentWidth: document.documentElement.scrollWidth,
          bodyWidth: document.body?.scrollWidth ?? 0,
          bodyText: document.body?.innerText?.trim().slice(0, 300) ?? "",
          rootChildren: document.getElementById("root")?.childElementCount ?? 0,
        }));
        const overflow = Math.max(state.documentWidth, state.bodyWidth) > state.width + 1;
        if (!response || response.status() >= 400) {
          failures.push(`${viewport.name} ${route}: HTTP ${response?.status() ?? "no response"}`);
        }
        if (!state.bodyText && state.rootChildren === 0) {
          failures.push(`${viewport.name} ${route}: blank page`);
        }
        if (overflow) {
          failures.push(`${viewport.name} ${route}: horizontal overflow (${state.documentWidth}px document / ${state.width}px viewport)`);
        }
        if (errors.length) failures.push(`${viewport.name} ${route}: runtime errors: ${errors.join("; ")}`);
        checks++;
        if (route === "/") {
          await page.screenshot({
            path: `${outputDir}/home-${viewport.name}-${viewport.width}x${viewport.height}.png`,
            fullPage: true,
          });
        }
        console.log(`${failures.some(f => f.startsWith(`${viewport.name} ${route}:`)) ? "FAIL" : "PASS"} ${viewport.name} ${route}`);
      } catch (error) {
        failures.push(`${viewport.name} ${route}: ${error.message}`);
        console.log(`FAIL ${viewport.name} ${route}: ${error.message}`);
      } finally {
        page.off("pageerror", onPageError);
      }
    }
    await context.close();
  }
} finally {
  await browser.close();
}

console.log(`Checked ${checks} route/viewport combinations across ${viewports.length} viewports and ${routes.length} routes.`);
if (failures.length) {
  console.error(`${failures.length} responsive smoke failure(s):`);
  for (const failure of failures) console.error(` - ${failure}`);
  process.exitCode = 1;
}
