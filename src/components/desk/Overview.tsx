import { useQuery } from "@tanstack/react-query";
import { repliesQuery, normalize, settingsQuery } from "@/lib/bank";
import { ownerBankQuery, APP_LABEL } from "./shared";
import { supabase } from "@/integrations/supabase/client";

export function Overview() {
  const bank = useQuery(ownerBankQuery);
  const replies = useQuery(repliesQuery);
  const settings = useQuery(settingsQuery);
  const activity = useQuery({
    queryKey: ["desk-recent-activity"],
    queryFn: async () => {
      const [{ data: answers, error: answerError }, { data: people, error: peopleError }] = await Promise.all([
        supabase.from("answers").select("id,user_id,question_id,answer,status,updated_at").order("updated_at", { ascending: false }).limit(12),
        supabase.from("respondents").select("user_id,display_name,email"),
      ]);
      if (answerError) throw answerError;
      if (peopleError) throw peopleError;
      return { answers, names: new Map((people ?? []).map((person) => [person.user_id, person.display_name || person.email || "A visitor"])) };
    },
  });
  if (!bank.data || !replies.data || !settings.data) return <p className="font-hand text-mauve">Counting every last question…</p>;
  const all = (["romantic", "friendship", "jar"] as const).flatMap((app) => bank.data[app].flatMap((c) => c.questions.map((q) => ({ app, c, q }))));
  const groups = new Map<string, typeof all>();
  all.filter((x) => !x.q.archived_at).forEach((x) => { const k = normalize(x.q.text); groups.set(k, [...(groups.get(k) ?? []), x]); });
  const dups = [...groups.values()].filter((g) => g.length > 1);
  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-3">
        {(["romantic", "friendship", "jar"] as const).map((app) => {
          const qs = bank.data[app].flatMap((c) => c.questions);
          const live = qs.filter((q) => !q.archived_at);
          const withReply = live.filter((q) => replies.data.has(q.id)).length;
          return (
            <div key={app} className="paper p-5">
              <h3 className="text-2xl">{APP_LABEL[app]}</h3>
              <ul className="mt-2 space-y-0.5 text-sm">
                <li><b>{live.length}</b> questions in <b>{bank.data[app].length}</b> chapters</li>
                <li><b>{withReply}</b> with published replies · <b>{live.length - withReply}</b> without</li>
                <li><b>{live.filter((q) => q.required).length}</b> required · <b>{live.filter((q) => !q.required).length}</b> optional</li>
                <li><b>{qs.length - live.length}</b> archived · <b>{live.filter((q) => q.hidden).length}</b> hidden</li>
                {app !== "jar" && <li>Full Nosy Mode: <b>{settings.data.nosy_mode[app] ? "on" : "off"}</b></li>}
              </ul>
            </div>
          );
        })}
      </div>
      <div className="paper p-5">
        <h3 className="text-2xl">Duplicate questions detected ({dups.length})</h3>
        <p className="text-sm text-muted-foreground">Same wording in more than one place. These are kept on purpose — review them before publishing.</p>
        <ul className="mt-3 max-h-[480px] space-y-2 overflow-auto text-sm">
          {dups.map((g) => (
            <li key={g[0]?.q.id} className="rounded-xl bg-muted p-2">
              <b>{g[0]?.q.text}</b>
              <div className="text-xs text-muted-foreground">{g.map((x) => `${APP_LABEL[x.app]} · Ch. ${x.c.number} ${x.c.title} #${x.q.position + 1}`).join("  ·  ")}</div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
