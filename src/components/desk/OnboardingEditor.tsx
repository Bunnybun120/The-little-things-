import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { SaveFeedback } from "@/components/app/SaveFeedback";
import { useUnsavedChangesWarning } from "@/components/app/save-state";
import { DEFAULT_ONBOARDING_CONTENT, onboardingContentQuery, type OnboardingContent, type OnboardingStepKey } from "@/lib/onboarding";

const stepLabels: Record<OnboardingStepKey, string> = {
  profile: "Profile setup",
  conversation: "Conversation introduction",
  connection: "Connection setup",
  shared: "Shared spaces",
  play: "Games and activities",
};

export function OnboardingEditor() {
  const qc = useQueryClient();
  const saved = useQuery(onboardingContentQuery);
  const [content, setContent] = useState<OnboardingContent>(DEFAULT_ONBOARDING_CONTENT);
  const [dirty, setDirty] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  useUnsavedChangesWarning(dirty);

  useEffect(() => {
    if (saved.data && !dirty) setContent(saved.data);
  }, [saved.data, dirty]);

  const update = (patch: Partial<OnboardingContent>) => {
    setContent(current => ({ ...current, ...patch }));
    setDirty(true);
  };
  const updateStep = (key: OnboardingStepKey, patch: { title?: string; body?: string }) => {
    update({ steps: content.steps.map(step => step.key === key ? { ...step, ...patch } : step) });
  };
  const updateAccountFlow = (patch: Partial<OnboardingContent["accountFlow"]>) => update({ accountFlow: { ...content.accountFlow, ...patch } });
  const save = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.from("site_settings")
        .upsert({ key: "onboarding_content", value: content as unknown as NonNullable<Json> }, { onConflict: "key" })
        .select("key,value").single();
      if (error) throw error;
      if (data.key !== "onboarding_content") throw new Error("Supabase did not confirm the onboarding content.");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["onboarding-content"] });
      setLastSavedAt(new Date().toISOString());
      setDirty(false);
    },
  });

  if (saved.isLoading) return <p className="text-sm text-muted-foreground">Loading the visitor welcome guide…</p>;
  if (saved.error) return <p role="alert" className="text-sm text-destructive">The onboarding guide couldn't be loaded: {saved.error.message}</p>;

  return <div className="space-y-4">
    <SaveFeedback status={save.isPending ? "saving" : save.isError ? "error" : dirty ? "unsaved" : lastSavedAt ? "saved" : "idle"} lastSavedAt={lastSavedAt} error={save.error?.message}/>
    <section className="studio-panel space-y-3">
      <div><h3>Visitor welcome</h3><p>These words appear at the top of the real Discover page. The destinations stay connected to working site areas.</p></div>
      <label className="block space-y-1 text-sm font-medium">Eyebrow<input value={content.eyebrow} onChange={e=>update({eyebrow:e.target.value})} maxLength={80} className="w-full rounded-xl border bg-background p-3"/></label>
      <label className="block space-y-1 text-sm font-medium">Welcome title<input value={content.title} onChange={e=>update({title:e.target.value})} maxLength={100} className="w-full rounded-xl border bg-background p-3"/></label>
      <label className="block space-y-1 text-sm font-medium">Introduction<textarea value={content.description} onChange={e=>update({description:e.target.value})} rows={3} maxLength={600} className="w-full rounded-xl border bg-background p-3"/></label>
    </section>
    <section className="studio-panel space-y-3">
      <div><h3>First steps</h3><p>Edit the five guide cards shown to visitors. Their destinations remain tied to the real profile, conversation, connection, shared-space and play areas.</p></div>
      {content.steps.map((step,index)=><article key={step.key} className="space-y-2 rounded-xl border p-3">
        <div className="flex items-center justify-between gap-2"><b className="text-sm">{index+1}. {stepLabels[step.key]}</b><span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Live destination</span></div>
        <label className="block space-y-1 text-sm">Card title<input value={step.title} onChange={e=>updateStep(step.key,{title:e.target.value})} maxLength={90} className="w-full rounded-lg border bg-background p-2.5"/></label>
        <label className="block space-y-1 text-sm">Card description<textarea value={step.body} onChange={e=>updateStep(step.key,{body:e.target.value})} rows={2} maxLength={280} className="w-full rounded-lg border bg-background p-2.5"/></label>
      </article>)}
    </section>
    <section className="studio-panel space-y-3">
      <div><h3>Sign-in & account creation</h3><p>These fields control the real email sign-in, account creation and password-recovery screen. The form behaviour and email-only authentication stay unchanged.</p></div>
      <div className="grid gap-3 sm:grid-cols-2">
        {([
          ["eyebrow","Story eyebrow"],["storyHeading","Story heading"],["storyBody","Story introduction"],["signoff","Story sign-off"],
          ["signInTitle","Sign-in heading"],["signUpTitle","Create-account heading"],["recoveryTitle","Password-recovery heading"],["passwordResetTitle","New-password heading"],
          ["intro","Form introduction"],["signInButton","Sign-in button"],["signUpButton","Create-account button"],["recoveryButton","Recovery button"],["passwordResetButton","Password-reset button"],
          ["forgotPassword","Forgot-password link"],["newAccount","Create-account switch link"],["existingAccount","Sign-in switch link"],["backToSignIn","Back-to-sign-in link"],
          ["confirmationMessage","Email confirmation message"],["resetSentMessage","Password-reset confirmation"],["privacyDisclosure","Privacy disclosure"]
        ] as const).map(([key,label])=><label key={key} className="block space-y-1 text-sm font-medium">{label}{["storyBody","intro","confirmationMessage","resetSentMessage","privacyDisclosure"].includes(key)?<textarea rows={key==="privacyDisclosure"?5:3} value={content.accountFlow[key]} onChange={e=>updateAccountFlow({[key]:e.target.value})}/>:<input value={content.accountFlow[key]} onChange={e=>updateAccountFlow({[key]:e.target.value})} maxLength={key==="storyHeading"?140:120}/>}</label>)}
      </div>
    </section>
    <button type="button" onClick={()=>save.mutate()} disabled={!dirty||save.isPending} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-50"><Save size={15}/>{save.isPending?"Saving…":"Save onboarding & account flow"}</button>
  </div>;
}
