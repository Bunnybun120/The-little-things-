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


describe("Creative Studio responsive workspace structure", () => {
  const styles = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");
  const workbenchSource = readFileSync(resolve(process.cwd(), "src/components/desk/StudioWorkbench.tsx"), "utf8");

  it("uses one full-width workspace track beneath the Studio app shell", () => {
    const selector = ".app-frame.studio-context-shell .creative-studio .studio-workbench";
    const index = styles.lastIndexOf(selector);
    expect(index).toBeGreaterThan(-1);
    const rule = styles.slice(index, styles.indexOf("}", index));
    expect(rule).toContain("display:block!important");
    expect(rule).toContain("grid-template-columns:minmax(0,1fr)!important");
  });

  it("keeps the visitor preview's selected mobile width instead of overriding it", () => {
    const selector = ".studio-visitor-frame.preview-mobile";
    const index = styles.lastIndexOf(selector);
    expect(index).toBeGreaterThan(-1);
    const rule = styles.slice(index, styles.indexOf("}", index));
    expect(rule).toContain("width:100%");
    expect(rule).not.toContain("!important");
    expect(workbenchSource).toContain('mobile: { width: 390');
    expect(workbenchSource).toContain("maxWidth:currentResponsive.width");
  });
});

describe("Shared-space privacy field grouping", () => {
  const source = readFileSync(resolve(process.cwd(), "src/components/keeps/RelationshipHub.tsx"), "utf8");
  const fieldsStart = source.indexOf("const fields:Array<[string,string]>=[");
  const fieldsEnd = source.indexOf("];", fieldsStart);
  const groupStart = source.indexOf("const privacyGroups:Array<{title:string;description:string;keys:string[]}>=");
  const groupEnd = source.indexOf("];", groupStart);
  const fields = [...source.slice(fieldsStart, fieldsEnd).matchAll(/\["([^"]+)"/g)].map(match => match[1]);
  const groupsSource = source.slice(groupStart, groupEnd);
  const groups = [...groupsSource.matchAll(/keys:\[([^\]]+)\]/g)];
  const groupedFields = groups.flatMap(group => [...group[1].matchAll(/"([^"]+)"/g)].map(match => match[1]));

  it("places every privacy control in exactly one of the five groups", () => {
    expect(groups).toHaveLength(5);
    expect(groupedFields).toHaveLength(fields.length);
    expect(new Set(groupedFields).size).toBe(groupedFields.length);
    expect([...groupedFields].sort()).toEqual([...fields].sort());
  });
});
