import { describe, expect, it } from "vitest";
import { countMutualSharedStreak, dailyQuestionForDate } from "./relationship-utils";

describe("daily relationship prompts", () => {
  it("returns a stable shared prompt for the same date", () => {
    expect(dailyQuestionForDate("2026-12-23")).toBe(dailyQuestionForDate("2026-12-23"));
  });

  it("counts only consecutive days where both people chose to share", () => {
    const prompts = [
      { id: "today", prompt_date: "2026-12-23" },
      { id: "yesterday", prompt_date: "2026-12-22" },
      { id: "older", prompt_date: "2026-12-20" },
    ];
    const answers = [
      { prompt_id: "today", user_id: "a", visibility: "shared" },
      { prompt_id: "today", user_id: "b", visibility: "shared" },
      { prompt_id: "yesterday", user_id: "a", visibility: "shared" },
      { prompt_id: "yesterday", user_id: "b", visibility: "shared" },
      { prompt_id: "older", user_id: "a", visibility: "shared" },
      { prompt_id: "older", user_id: "b", visibility: "shared" },
    ];
    expect(countMutualSharedStreak(prompts, answers, "a", "2026-12-23")).toBe(2);
  });

  it("does not count private answers or resume a streak across a gap", () => {
    const prompts = [
      { id: "today", prompt_date: "2026-12-23" },
      { id: "yesterday", prompt_date: "2026-12-22" },
      { id: "older", prompt_date: "2026-12-20" },
    ];
    const answers = [
      { prompt_id: "today", user_id: "a", visibility: "shared" },
      { prompt_id: "today", user_id: "b", visibility: "private" },
      { prompt_id: "yesterday", user_id: "a", visibility: "shared" },
      { prompt_id: "yesterday", user_id: "b", visibility: "shared" },
      { prompt_id: "older", user_id: "a", visibility: "shared" },
      { prompt_id: "older", user_id: "b", visibility: "shared" },
    ];
    expect(countMutualSharedStreak(prompts, answers, "a", "2026-12-23")).toBe(0);
  });
});
