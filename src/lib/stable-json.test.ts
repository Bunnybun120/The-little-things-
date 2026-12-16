import { describe, expect, it } from "vitest";
import { stableJson } from "./stable-json";

describe("stableJson", () => {
  it("compares nested objects without depending on key order", () => {
    expect(stableJson({ second: 2, first: { right: true, left: false } }))
      .toBe(stableJson({ first: { left: false, right: true }, second: 2 }));
  });

  it("preserves array order and JSON null values", () => {
    expect(stableJson({ values: [2, 1], missing: null }))
      .not.toBe(stableJson({ values: [1, 2], missing: null }));
  });
});
