import { describe, expect, it } from "vitest";
import { DEFAULT_ONBOARDING_CONTENT, normalizeOnboardingContent } from "./onboarding";

describe("visitor onboarding content", () => {
  it("uses a complete default guide when no saved content exists", () => {
    expect(normalizeOnboardingContent(null)).toEqual(DEFAULT_ONBOARDING_CONTENT);
  });

  it("preserves editable copy while keeping the five real destination keys stable", () => {
    const result = normalizeOnboardingContent({
      eyebrow: "hello there",
      title: "Begin here",
      description: "A small introduction.",
      steps: [
        { key: "profile", title: "Your page", body: "Choose what to share." },
        { key: "not-a-real-destination", title: "Fake link", body: "Should be ignored." },
      ],
    });
    expect(result.eyebrow).toBe("hello there");
    expect(result.title).toBe("Begin here");
    expect(result.steps).toHaveLength(5);
    expect(result.steps[0]).toEqual({ key: "profile", title: "Your page", body: "Choose what to share." });
    expect(result.steps.map(step => step.key)).toEqual(DEFAULT_ONBOARDING_CONTENT.steps.map(step => step.key));
  });

  it("merges editable account-flow copy with safe defaults", () => {
    const result = normalizeOnboardingContent({ accountFlow: { storyHeading: "A quieter welcome", signInButton: "Come back in", signUpButton: 42 } });
    expect(result.accountFlow.storyHeading).toBe("A quieter welcome");
    expect(result.accountFlow.signInButton).toBe("Come back in");
    expect(result.accountFlow.signUpButton).toBe(DEFAULT_ONBOARDING_CONTENT.accountFlow.signUpButton);
    expect(result.accountFlow.privacyDisclosure).toBe(DEFAULT_ONBOARDING_CONTENT.accountFlow.privacyDisclosure);
  });

  it("falls back safely when saved fields have invalid types", () => {
    const result = normalizeOnboardingContent({ title: 42, description: null, steps: "broken" });
    expect(result.title).toBe(DEFAULT_ONBOARDING_CONTENT.title);
    expect(result.description).toBe(DEFAULT_ONBOARDING_CONTENT.description);
    expect(result.steps).toEqual(DEFAULT_ONBOARDING_CONTENT.steps);
  });
});
