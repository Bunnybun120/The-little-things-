import { describe, expect, it } from "vitest";
import { countMutualSharedStreak, dailyQuestionForDate, nextCalendarOccurrence } from "./relationship-utils";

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

describe("annual calendar reminders", () => {
  it("moves past birthdays and anniversaries to their next yearly occurrence", () => {
    expect(nextCalendarOccurrence("2008-12-14", true, "2026-12-23")).toBe("2027-12-14");
    expect(nextCalendarOccurrence("2008-12-14", true, "2026-12-01")).toBe("2026-12-14");
  });

  it("keeps one-time dates unchanged", () => {
    expect(nextCalendarOccurrence("2027-04-05", false, "2026-12-23")).toBe("2027-04-05");
  });

  it("handles February 29 in non-leap years", () => {
    expect(nextCalendarOccurrence("2000-02-29", true, "2026-03-01")).toBe("2027-02-28");
  });
});
