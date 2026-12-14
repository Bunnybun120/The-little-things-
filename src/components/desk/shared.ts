import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchBank } from "@/lib/bank";
import type { Tables } from "@/integrations/supabase/types";

export const ownerBankQuery = queryOptions({
  queryKey: ["owner-bank"],
  queryFn: async () => {
    const [romantic, friendship, jar] = await Promise.all([fetchBank("romantic"), fetchBank("friendship"), fetchBank("jar")]);
    return { romantic, friendship, jar };
  },
});

export const draftsQuery = queryOptions({
  queryKey: ["reply-drafts"],
  queryFn: async () => {
    const out: Tables<"reply_drafts">[] = [];
    for (let f = 0; ; f += 1000) {
      const { data, error } = await supabase.from("reply_drafts").select("*").range(f, f + 999);
      if (error) throw error;
      out.push(...data);
      if (data.length < 1000) break;
    }
    return new Map(out.map((d) => [d.question_id, d]));
  },
});

export const btn = "rounded-xl border bg-card px-3 py-1.5 text-sm hover:bg-muted disabled:opacity-40";
export const btnPrimary = "rounded-xl bg-primary px-3 py-1.5 text-sm font-bold text-primary-foreground disabled:opacity-40";
export const input = "w-full rounded-xl border bg-card p-2 text-sm";
export const APP_LABEL = { romantic: "Romantic", friendship: "Friendship", jar: "Question jar" } as const;
