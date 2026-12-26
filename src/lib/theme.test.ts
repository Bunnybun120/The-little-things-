import { beforeEach, describe, expect, it, vi } from "vitest";

const CACHE_KEY = "ltbu:theme-snapshot:v1";

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.removeAttribute("data-studio-page");
  document.documentElement.style.cssText = "";
  vi.resetModules();
});

describe("site-wide theme persistence", () => {
  it("applies the selected theme and saves a startup snapshot", async () => {
    const { applyTheme } = await import("./theme");
    applyTheme("champagne");

    expect(document.documentElement.getAttribute("data-theme")).toBe("champagne");
    const snapshot = JSON.parse(localStorage.getItem(CACHE_KEY) ?? "{}");
    expect(snapshot.theme).toBe("champagne");
    expect(snapshot.version).toBe(1);
  });

  it("restores the saved theme and design tokens before React effects run", async () => {
    localStorage.setItem(CACHE_KEY, JSON.stringify({
      version: 1,
      theme: "evening",
      styles: { "--background": "#181522", "--foreground": "#eeeaf7", "--site-max-width": "1580px" },
      data: { ornaments: "minimal", motion: "off", studioPage: "romantic" },
    }));

    await import("./theme");

    expect(document.documentElement.getAttribute("data-theme")).toBe("evening");
    expect(document.documentElement.style.getPropertyValue("--background")).toBe("#181522");
    expect(document.documentElement.style.getPropertyValue("--site-max-width")).toBe("1580px");
    expect(document.documentElement.dataset["ornaments"]).toBe("minimal");
    expect(document.documentElement.dataset["motion"]).toBe("off");
  });

  it("ignores an invalid theme slug while restoring cached design tokens", async () => {
    localStorage.setItem(CACHE_KEY, JSON.stringify({
      version: 1,
      theme: "unknown-theme",
      styles: { "--background": "#123456" },
      data: { ornaments: "layered" },
    }));

    await import("./theme");

    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
    expect(document.documentElement.style.getPropertyValue("--background")).toBe("#123456");
  });
});
