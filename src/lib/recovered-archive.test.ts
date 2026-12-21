import { describe, expect, it } from "vitest";
import { bonusRounds } from "@/data/bonus-game.generated";
import { recoveredReplies } from "@/data/recovered-replies.generated";

describe("recovered archive build output", () => {
  it("contains all 322 sequential, complete Bonus Game rounds", () => {
    expect(bonusRounds).toHaveLength(322);
    expect(bonusRounds.map((round) => round.number)).toEqual(Array.from({ length: 322 }, (_, index) => index + 1));
    expect(bonusRounds.every((round) => round.prompt.trim() && round.originalResponse.trim() && round.answer.trim())).toBe(true);
  });

  it("contains only the 862 recovered direct replies eligible for import", () => {
    expect(recoveredReplies).toHaveLength(862);
    expect(new Set(recoveredReplies.map((reply) => reply.number)).size).toBe(recoveredReplies.length);
    expect(recoveredReplies.every((reply) => reply.text.trim() && reply.answer.trim())).toBe(true);
  });
});
