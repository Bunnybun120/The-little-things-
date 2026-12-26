import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const playwrightRoot = process.env.PLAYWRIGHT_PACKAGE_ROOT;
if (!playwrightRoot) throw new Error("Set PLAYWRIGHT_PACKAGE_ROOT to the cached Playwright package directory.");
const { chromium } = await import(pathToFileURL(resolve(playwrightRoot, "index.mjs")).href);

const baseUrl = process.env.PROFILE_EDITOR_SMOKE_URL ?? "http://127.0.0.1:4174/profile-editor-smoke.html";
const outputDir = process.env.PROFILE_EDITOR_SCREENSHOT_DIR ?? "/tmp/tlttbu-responsive";
const viewports = [
  { width: 390, height: 844, columns: 1, name: "mobile" },
  { width: 810, height: 1080, columns: 1, name: "ipad" },
  { width: 1366, height: 900, columns: 2, name: "desktop" },
];

await mkdir(outputDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  for (const viewport of viewports) {
    const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 1 });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(baseUrl, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Edit profile/ }).click();
    await page.getByRole("group", { name: "Page background" }).getByRole("button", { name: "Gradient" }).click();
    await page.getByLabel("Page background gradient HEX 3").waitFor();
    await page.getByRole("button", { name: /Advanced editor/ }).click();
    await page.getByRole("button", { name: /Privacy/ }).click();
    await page.getByRole("checkbox", { name: "Status" }).waitFor();

    const layout = await page.locator(".profile-editor-layout").evaluate(element => {
      const style = getComputedStyle(element);
      return {
        columns: style.gridTemplateColumns.split(" ").filter(Boolean).length,
        viewportWidth: window.innerWidth,
        documentWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      };
    });
    if (layout.columns !== viewport.columns) {
      throw new Error(`${viewport.name}: expected ${viewport.columns} editor columns, got ${layout.columns}`);
    }
    if (layout.documentWidth > layout.clientWidth + 1) {
      throw new Error(`${viewport.name}: horizontal overflow (${layout.documentWidth}px document / ${layout.clientWidth}px viewport)`);
    }
    if (errors.length) throw new Error(`${viewport.name}: browser errors: ${errors.join("; ")}`);

    await page.screenshot({
      path: `${outputDir}/profile-editor-${viewport.name}-${viewport.width}x${viewport.height}.png`,
      fullPage: true,
    });
    console.log(`PASS ${viewport.name} ${viewport.width}x${viewport.height}: ${layout.columns} column(s), no horizontal overflow`);
    await page.close();
  }
} finally {
  await browser.close();
}
