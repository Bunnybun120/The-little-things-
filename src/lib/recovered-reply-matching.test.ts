import { describe, expect, it } from "vitest";
import { resolveArchiveQuestion, selectMappingsToPersist, type ArchiveQuestionMatch } from "./recovered-reply-matching";

describe("recovered archive question matching", () => {
  it("repairs an archived saved match when exactly one active exact-text replacement exists", () => {
    const archived: ArchiveQuestionMatch = { id: "old", archived_at: "2026-12-01" };
    const active: ArchiveQuestionMatch = { id: "current", archived_at: null };
    expect(resolveArchiveQuestion(archived, [active], true)).toEqual({ question: active, remapped: true });
  });

  it("does not guess when repeated wording has multiple active candidates", () => {
    const archived = { id: "old", archived_at: "2026-12-01" };
    const active: ArchiveQuestionMatch[] = [{ id: "one", archived_at: null }, { id: "two", archived_at: null }];
    expect(resolveArchiveQuestion(archived, active, true)).toEqual({ question: undefined, remapped: false });
  });

  it("preserves a valid active saved mapping", () => {
    const active = { id: "current", archived_at: null };
    expect(resolveArchiveQuestion(active, [active], true)).toEqual({ question: active, remapped: false });
  });

  it("uses a unique exact match for a new archive entry without marking it as a remap", () => {
    const active = { id: "current", archived_at: null };
    expect(resolveArchiveQuestion(undefined, [active], false)).toEqual({ question: active, remapped: false });
  });
});


describe("review-only archive mapping persistence", () => {
  it("persists only links to replies or drafts that already exist", () => {
    const mappings = [{ archive_number: 1, question_id: "existing" }, { archive_number: 2, question_id: "new" }];
    expect(selectMappingsToPersist(true, mappings, new Set(["existing"]))).toEqual([mappings[0]]);
  });

  it("allows the full import to persist every newly resolved mapping", () => {
    const mappings = [{ archive_number: 1, question_id: "existing" }, { archive_number: 2, question_id: "new" }];
    expect(selectMappingsToPersist(false, mappings, new Set(["existing"]))).toEqual(mappings);
  });
});
