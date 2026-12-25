import { describe, expect, it } from "vitest";
import { STUDIO_ROOMS } from "@/lib/studio-rooms";

describe("Creative Studio workroom inventory", () => {
  it("contains exactly 35 uniquely addressable workrooms", () => {
    const ids = STUDIO_ROOMS.map(room => room.id);
    expect(ids).toHaveLength(35);
    expect(new Set(ids).size).toBe(35);
    expect(ids).toContain("overview");
    expect(ids).toContain("profile");
    expect(ids).toContain("voice");
    expect(ids).toContain("page");
    expect(ids).toContain("directory");
  });

  it("gives every workroom a usable title, purpose, and category", () => {
    for (const room of STUDIO_ROOMS) {
      expect(room.label.trim().length).toBeGreaterThan(2);
      expect(room.note.trim().length).toBeGreaterThan(5);
      expect(room.group.trim().length).toBeGreaterThan(2);
    }
  });
});
