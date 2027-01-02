import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const baseUrl = process.env.PROFILE_EDITOR_SMOKE_URL ?? "http://127.0.0.1:4174/profile-editor-smoke.html";
const outputDir = process.env.PROFILE_EDITOR_SCREENSHOT_DIR ?? "/tmp/tlttbu-responsive";
const viewports = [
  { width: 360, height: 800, name: "phone-compact" },
  { width: 390, height: 844, name: "phone-large" },
  { width: 810, height: 1080, name: "ipad-portrait" },
  { width: 1024, height: 768, name: "tablet-landscape" },
  { width: 1366, height: 768, name: "pc-common" },
  { width: 1920, height: 1080, name: "pc-full-hd" },
];

await mkdir(outputDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  for (const viewport of viewports) {
    const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 1 });
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push("console: " + message.text()); });
    page.on("requestfailed", request => errors.push("request failed: " + request.url() + " — " + request.failure()?.errorText));
    const step = async (name, action) => {
      try { await action(); console.log(`PASS ${viewport.name}: ${name}`); }
      catch (error) { throw new Error(`${viewport.name}: ${name}: ${error instanceof Error ? error.message : String(error)}`); }
    };
    try {
      await step("load fixture", () => page.goto(baseUrl, { waitUntil: "domcontentloaded" }));
      await step("initial edit button", () => page.getByRole("button", { name: /Edit profile/ }).waitFor({ state: "visible" }));
      await step("initial biography preview", () => page.getByText("Preview field: all profile details update live.", { exact: true }).waitFor({ state: "visible" }));
      await step("secondary preview field", () => page.getByText("A secondary preview field.", { exact: true }).waitFor({ state: "visible" }));
      await step("sample age preview", () => page.getByText("Sample age", { exact: true }).waitFor({ state: "visible" }));
      await step("sample city preview", () => page.getByText("Sample city", { exact: false }).waitFor({ state: "visible" }));
      await step("pronouns preview", () => page.getByText("they/them", { exact: false }).waitFor({ state: "visible" }));
      await step("private preview marker", () => page.getByText("Private · only you can see this").first().waitFor({ state: "visible" }));
      await step("enter editor", () => page.getByRole("button", { name: /Edit profile/ }).click());
      const bioEditor = page.locator("textarea").first();
      await step("edit biography", () => bioEditor.fill("Live preview update check."));
      await step("live biography update", () => page.getByRole("article").getByText("Live preview update check.", { exact: true }).waitFor({ state: "visible" }));
      await step("open advanced editor", () => page.getByRole("button", { name: /Advanced editor/ }).click());
      await step("open style section", () => page.locator(".profile-section-tabs button").filter({ hasText: "Style" }).click());
      await step("expand custom palette controls", () => page.locator("details").filter({ hasText: "Custom profile colors & gradients" }).locator("summary").click());
      await step("enable gradient", () => page.getByRole("group", { name: "Page background" }).getByRole("button", { name: "Gradient" }).click());
      await step("gradient third color control", () => page.getByLabel("Page background gradient HEX 3").waitFor({ state: "visible" }));
      await step("expand status bubble controls", () => page.locator("details").filter({ hasText: "Discord-style status bubble" }).locator("summary").click());
      const bubbleStyleSelect = page.getByLabel("Bubble style");
      for (const style of ["speech", "talking", "whispering", "thinking", "excited", "shouting", "pill", "soft", "outline", "glass", "minimal"]) {
        await step(`select ${style} bubble`, () => bubbleStyleSelect.selectOption(style));
        const position = await page.evaluate(() => {
          const text = [...document.querySelectorAll("span")].find(element => element.textContent === "Testing the little details ♡");
          const bubble = text?.parentElement;
          const row = bubble?.closest(".relative.z-10");
          const avatar = row?.querySelector(":scope > div");
          if (!bubble || !row || !avatar) return null;
          const bubbleRect = bubble.getBoundingClientRect();
          const avatarRect = avatar.getBoundingClientRect();
          const rowRect = row.getBoundingClientRect();
          return { bubbleLeft: bubbleRect.left, bubbleRight: bubbleRect.right, avatarRight: avatarRect.right, rowRight: rowRect.right };
        });
        if (!position) throw new Error(`Could not measure the ${style} status bubble in the live preview.`);
        if (position.bubbleLeft < position.avatarRight - 1 || position.bubbleRight > position.rowRight + 1) {
          throw new Error(`${style} status bubble drifted outside its avatar-relative layout slot: ${JSON.stringify(position)}`);
        }
        console.log(`PASS ${viewport.name}: ${style} status bubble stays anchored beside avatar`);
      }
      await step("open privacy section", () => page.locator(".profile-section-tabs button").filter({ hasText: "Privacy" }).click());
      await step("expand identity privacy", () => page.locator("details").filter({ hasText: "Basics and identity" }).locator("summary").click());
      await step("status privacy control", () => page.getByRole("checkbox", { name: "Status" }).waitFor({ state: "visible" }));
      for (const field of ["Age", "Location"]) {
        const privacyToggle = page.getByRole("checkbox", { name: field });
        if (await privacyToggle.isChecked()) throw new Error(`${field} should start private in the profile smoke fixture.`);
      }
      console.log(`PASS ${viewport.name}: age and location start private`);

      const layout = await page.locator(".profile-editor-layout").evaluate(element => {
        const style = getComputedStyle(element);
        return {
          columns: style.gridTemplateColumns.split(" ").filter(Boolean).length,
          viewportWidth: window.innerWidth,
          documentWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
          overflowElements: [...document.querySelectorAll("body *")].map(element => {
            const rect = element.getBoundingClientRect();
            const style = getComputedStyle(element);
            return { tag: element.tagName.toLowerCase(), id: element.id, className: typeof element.className === "string" ? element.className.slice(0, 100) : "", left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width), scrollWidth: element.scrollWidth, overflowX: style.overflowX };
          }).filter(item => item.width > 0 && (item.right > window.innerWidth + 1 || item.left < -1)).sort((a, b) => b.right - a.right).slice(0, 18),
        };
      });
      const expectedColumns = viewport.width >= 1280 ? 2 : 1;
      if (layout.columns !== expectedColumns) throw new Error(`${viewport.name}: expected ${expectedColumns} editor columns, got ${layout.columns}`);
      if (layout.documentWidth > layout.clientWidth + 1) { console.error(`${viewport.name}: overflow elements: ${JSON.stringify(layout.overflowElements)}`); throw new Error(`${viewport.name}: horizontal overflow (${layout.documentWidth}px document / ${layout.clientWidth}px viewport)`); }
      if (errors.length) throw new Error(`${viewport.name}: browser errors: ${errors.join("; ")}`);
      await page.screenshot({ path: `${outputDir}/profile-editor-${viewport.name}-${viewport.width}x${viewport.height}.png`, fullPage: true });
      console.log(`PASS ${viewport.name} ${viewport.width}x${viewport.height}: ${layout.columns} column(s), no horizontal overflow`);
    } catch (error) {
      try { await page.screenshot({ path: `${outputDir}/profile-editor-FAILED-${viewport.name}.png`, fullPage: true }); } catch {}
      console.error(`FAIL ${viewport.name}: ${error instanceof Error ? error.stack : String(error)}`);
      if (errors.length) console.error("Browser diagnostics:", errors.join("; "));
      throw error;
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
