import { describe, expect, it } from "vitest";
import { moveBefore } from "./reorder";

describe("moveBefore", () => {
  it("moves an item before the drop target", () => {
    expect(moveBefore(["a", "b", "c"], "a", "c")).toEqual(["b", "a", "c"]);
    expect(moveBefore(["a", "b", "c"], "c", "a")).toEqual(["c", "a", "b"]);
  });

  it("moves an item to the end when no target is provided", () => {
    expect(moveBefore(["a", "b", "c"], "a", null)).toEqual(["b", "c", "a"]);
  });

  it("leaves the list unchanged when either id is not reorderable", () => {
    expect(moveBefore(["a", "b"], "missing", "a")).toEqual(["a", "b"]);
    expect(moveBefore(["a", "b"], "a", "missing")).toEqual(["b", "a"]);
    expect(moveBefore(["a", "b"], "a", "a")).toEqual(["a", "b"]);
  });
});
