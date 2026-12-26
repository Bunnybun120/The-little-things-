import { describe, expect, it } from "vitest";
import { isCompletionCheckpoint, isCompletedAnswerStatus } from "./conversation-state";

describe("isCompletionCheckpoint", () => {
  const completedAtLastQuestion = {
    completed: 12,
    total: 12,
    chapterIndex: 2,
    chapterCount: 3,
    questionIndex: 3,
    questionCount: 4,
  };

  it("shows the completion letter at the final question once every response is saved", () => {
    expect(isCompletionCheckpoint(completedAtLastQuestion)).toBe(true);
  });

  it("allows visitors to revisit earlier questions after completing the application", () => {
    expect(isCompletionCheckpoint({ ...completedAtLastQuestion, chapterIndex: 0, questionIndex: 0 })).toBe(false);
  });

  it("does not show completion while any response is still missing", () => {
    expect(isCompletionCheckpoint({ ...completedAtLastQuestion, completed: 11 })).toBe(false);
  });
});


describe("isCompletedAnswerStatus", () => {
  it.each(["answered", "skipped", "undisclosed"])("counts %s as completed", (status) => {
    expect(isCompletedAnswerStatus(status)).toBe(true);
  });

  it.each(["later", "draft", "", undefined, null])("does not count %s as completed", (status) => {
    expect(isCompletedAnswerStatus(status)).toBe(false);
  });
});
