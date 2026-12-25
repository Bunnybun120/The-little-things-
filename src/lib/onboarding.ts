import { supabase } from "@/integrations/supabase/client";

export type OnboardingStepKey = "profile" | "conversation" | "connection" | "shared" | "play";
export type OnboardingStep = { key: OnboardingStepKey; title: string; body: string };
export type AccountFlowContent = { eyebrow: string; storyHeading: string; storyBody: string; signoff: string; signInTitle: string; signUpTitle: string; recoveryTitle: string; passwordResetTitle: string; intro: string; signInButton: string; signUpButton: string; recoveryButton: string; passwordResetButton: string; forgotPassword: string; newAccount: string; existingAccount: string; backToSignIn: string; confirmationMessage: string; resetSentMessage: string; privacyDisclosure: string };
export type OnboardingContent = { eyebrow: string; title: string; description: string; steps: OnboardingStep[]; accountFlow: AccountFlowContent };

export const DEFAULT_ONBOARDING_CONTENT: OnboardingContent = {
  eyebrow: "a gentle place to begin",
  title: "Start with the little things",
  description: "You don't have to explore everything at once. Begin wherever feels comfortable, and let this little world grow at your pace.",
  accountFlow: {
    eyebrow: "A tiny key for your little file",
    storyHeading: "A little room for the things you want to share.",
    storyBody: "Your place is yours. Sign in when you're ready, take your time, and come back whenever you like.",
    signoff: "— with care, always",
    signInTitle: "Welcome back ♡",
    signUpTitle: "Let's make you a key",
    recoveryTitle: "Reset your password",
    passwordResetTitle: "Choose a new password",
    intro: "Your answers are saved to your own account, so you can return on any device. Only you and I can ever read them.",
    signInButton: "Sign in",
    signUpButton: "Create my account",
    recoveryButton: "Send reset link",
    passwordResetButton: "Save new password",
    forgotPassword: "Forgot your password?",
    newAccount: "New here? Create an account",
    existingAccount: "Already have an account? Sign in",
    backToSignIn: "Back to sign in",
    confirmationMessage: "Check your inbox for a confirmation link, then come right back. ♡",
    resetSentMessage: "If an account exists for that address, a password reset link is on its way. ♡",
    privacyDisclosure: "Your email, and the answers, follow-ups and skip choices you send. Each respondent can only see their own answers. The owner of this site can read everyone's answers in a private desk and can delete a respondent's record on request. Your profile stays private unless you choose public visibility. Private answers, personal keepsakes and connected-only details are never listed in the public directory.",
  },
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
    accountFlow: Object.fromEntries(Object.entries(DEFAULT_ONBOARDING_CONTENT.accountFlow).map(([key, fallback]) => { const value = (saved.accountFlow as Record<string, unknown> | undefined)?.[key]; return [key, typeof value === "string" ? value : fallback]; })) as AccountFlowContent,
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
