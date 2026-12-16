import { describe, expect, it } from "vitest";
import { moveBefore, moveToPosition, moveVisibleToPosition } from "./reorder";

describe("moveBefore", () => {
  it("moves an item before the drop target", () => {
    expect(moveBefore(["a", "b", "c"], "a", "c")).toEqual(["b", "a", "c"]);
    expect(moveBefore(["a", "b", "c"], "c", "a")).toEqual(["c", "a", "b"]);
  });

  describe("moveToPosition", () => {
    it("places an item before or after a drop target", () => {
      expect(moveToPosition(["a", "b", "c"], "a", "b", "after")).toEqual(["b", "a", "c"]);
      expect(moveToPosition(["a", "b", "c"], "c", "a", "before")).toEqual(["c", "a", "b"]);
    });

    it("reorders visible questions without shifting archived question slots", () => {
      expect(moveVisibleToPosition(["a", "archived", "b", "c"], ["a", "b", "c"], "a", "b", "after"))
        .toEqual(["b", "archived", "a", "c"]);
    });

    it("keeps the original order when the moved or target item is missing", () => {
      expect(moveToPosition(["a", "b"], "missing", "a", "before")).toEqual(["a", "b"]);
      expect(moveToPosition(["a", "b"], "a", "missing", "after")).toEqual(["a", "b"]);
    });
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
