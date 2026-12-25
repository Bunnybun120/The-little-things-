import { supabase } from "@/integrations/supabase/client";

export type OnboardingStepKey = "profile" | "conversation" | "connection" | "shared" | "play";
export type OnboardingStep = { key: OnboardingStepKey; title: string; body: string };
export type OnboardingContent = { eyebrow: string; title: string; description: string; steps: OnboardingStep[] };

export const DEFAULT_ONBOARDING_CONTENT: OnboardingContent = {
  eyebrow: "a gentle place to begin",
  title: "Start with the little things",
  description: "You don't have to explore everything at once. Begin wherever feels comfortable, and let this little world grow at your pace.",
  steps: [
    { key: "profile", title: "Make a little space for yourself", body: "Choose what to share, what to keep private, and the details that feel like you." },
    { key: "conversation", title: "Start a conversation", body: "Try the romantic or friendship questions. Skip anything that doesn't feel right." },
    { key: "connection", title: "Connect with your person", body: "Create an invite or accept a code to unlock private shared spaces." },
    { key: "shared", title: "Keep the little things", body: "Save photos, letters, daily answers, memories and inside jokes together." },
    { key: "play", title: "Leave room for fun", body: "Try a game, make a memory quiz, or build a story with more than one ending." },
  ],
};

export function normalizeOnboardingContent(value: unknown): OnboardingContent {
  if (!value || typeof value !== "object") return DEFAULT_ONBOARDING_CONTENT;
  const saved = value as Partial<OnboardingContent>;
  const savedSteps = Array.isArray(saved.steps) ? saved.steps : [];
  return {
    eyebrow: typeof saved.eyebrow === "string" ? saved.eyebrow : DEFAULT_ONBOARDING_CONTENT.eyebrow,
    title: typeof saved.title === "string" ? saved.title : DEFAULT_ONBOARDING_CONTENT.title,
    description: typeof saved.description === "string" ? saved.description : DEFAULT_ONBOARDING_CONTENT.description,
    steps: DEFAULT_ONBOARDING_CONTENT.steps.map((step,index) => {
      const match = savedSteps.find(item => item && typeof item === "object" && (item as {key?:string}).key === step.key) as Partial<OnboardingStep> | undefined;
      return { key: step.key, title: typeof match?.title === "string" ? match.title : step.title, body: typeof match?.body === "string" ? match.body : step.body };
    }),
  };
}

export async function loadOnboardingContent() {
  const { data, error } = await supabase.from("site_settings").select("value").eq("key", "onboarding_content").maybeSingle();
  if (error) throw error;
  return normalizeOnboardingContent(data?.value);
}

export const onboardingContentQuery = {
  queryKey: ["onboarding-content"],
  queryFn: loadOnboardingContent,
  staleTime: 60_000,
};
