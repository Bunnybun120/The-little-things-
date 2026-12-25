import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("Creative Studio workroom inventory", () => {
  const source = readFileSync(resolve(process.cwd(), "src/components/desk/CreativeStudio.tsx"), "utf8");
  const start = source.indexOf("const ROOMS = [");
  const end = source.indexOf("] as const;", start);
  const inventory = source.slice(start, end);
  const roomIds = [...inventory.matchAll(/\bid:\s*"([^"]+)"/g)].map(match => match[1]);
  const rendererIds = [...source.matchAll(/\{activeRoom === "([^"]+)" &&/g)].map(match => match[1]);

  it("keeps 35 distinct workrooms, with the overview counted separately", () => {
    expect(roomIds.filter(id => id !== "overview")).toHaveLength(35);
    expect(new Set(roomIds).size).toBe(roomIds.length);
  });

  it("provides a dedicated renderer branch for every directory destination", () => {
    expect(roomIds.filter(id => !rendererIds.includes(id))).toEqual([]);
    expect(rendererIds).toContain("integrity");
    expect(rendererIds).toContain("overview");
  });
});
