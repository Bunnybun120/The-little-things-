/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LockKeyhole, Send, Sparkles, Unlock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type Secret = {
  id: string;
  connection_id: string;
  recipient_id: string;
  title: string | null;
  body: string | null;
  anonymous: boolean;
  reveal_at: string | null;
  opened_at: string | null;
  created_at: string;
};

export function SharedSecrets({ userId, partnerId, connectionId }: {
  userId: string;
  partnerId: string;
  connectionId: string;
}) {
  const qc = useQueryClient();
  useEffect(() => {
    const channel = supabase.channel("little-things-secret-inbox-" + connectionId)
      .on("postgres_changes", { event: "*", schema: "public", table: "little_things_inbox_events", filter: "connection_id=eq." + connectionId }, () => {
        void qc.invalidateQueries({ queryKey: ["little-things-secrets", connectionId, userId] });
      }).subscribe();
    const refresh = window.setInterval(() => { void qc.invalidateQueries({ queryKey: ["little-things-secrets", connectionId, userId] }); }, 60000);
    return () => { window.clearInterval(refresh); void supabase.removeChannel(channel); };
  }, [connectionId, userId, qc]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [revealAt, setRevealAt] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [notice, setNotice] = useState("");

  const secrets = useQuery({
    queryKey: ["little-things-secrets", connectionId, userId],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .rpc("list_little_things_secrets", { p_connection_id: connectionId });
      if (error) throw error;
      return (data ?? []) as Secret[];
    },
  });

  const send = useMutation({
    mutationFn: async () => {
      if (!title.trim() || !body.trim()) throw new Error("Give your secret a title and a little note.");
      const { error } = await (supabase as any).from("little_things_secrets").insert({
        connection_id: connectionId,
        sender_id: userId,
        recipient_id: partnerId,
        title: title.trim(),
        body: body.trim(),
        anonymous,
        reveal_at: revealAt ? new Date(revealAt).toISOString() : null,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      setTitle("");
      setBody("");
      setRevealAt("");
      setAnonymous(false);
      setNotice("Your little secret has been tucked into their inbox. ♡");
      await qc.invalidateQueries({ queryKey: ["little-things-secrets", connectionId, userId] });
    },
  });

  const markOpened = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from("little_things_secrets")
        .update({ opened_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["little-things-secrets", connectionId, userId] }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from("little_things_secrets").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["little-things-secrets", connectionId, userId] }),
  });

  const now = Date.now();
  const rows = secrets.data ?? [];
  const unread = rows.filter(secret => secret.recipient_id === userId && !secret.opened_at && (!secret.reveal_at || new Date(secret.reveal_at).getTime() <= Date.now())).length;
  return (
    <section className="space-y-4 rounded-3xl border border-violet-200/70 bg-gradient-to-br from-violet-50/80 via-background to-rose-50/70 p-5 md:p-6">
      <div>
        <div className="eyebrow">A note with a little mystery</div>
        <h3 className="mt-2 flex items-center gap-2 text-2xl"><LockKeyhole size={21}/> Little Secrets {unread>0&&<span className="rounded-full bg-rose-100 px-2 py-1 text-xs font-semibold text-rose-800">{unread} new</span>}</h3>
        <p className="mt-2 text-sm text-muted-foreground">Send a private note to your connected person. Keep it anonymous or seal it until a future date. Only the two connected accounts can access it, and anonymous sender details are not readable by the recipient.</p>
      </div>

      <div className="space-y-3 rounded-2xl border border-violet-100 bg-white/70 p-4">
        <input className="w-full rounded-xl border bg-background p-3" placeholder="Give your secret a title…" value={title} onChange={e => setTitle(e.target.value)} maxLength={120}/>
        <textarea className="min-h-28 w-full rounded-xl border bg-background p-3" placeholder="Something you've been meaning to say…" value={body} onChange={e => setBody(e.target.value)} maxLength={5000}/>
        <label className="block text-sm font-medium">Reveal after (optional)
          <input className="mt-1 block w-full rounded-xl border bg-background p-3" type="datetime-local" value={revealAt} onChange={e => setRevealAt(e.target.value)}/>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={anonymous} onChange={e => setAnonymous(e.target.checked)}/>
          Keep my name a secret
        </label>
        <button onClick={() => send.mutate()} disabled={!title.trim() || !body.trim() || send.isPending} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-bold text-primary-foreground disabled:opacity-50">
          <Send size={16}/>{send.isPending ? "Tucking it away…" : "Send a little secret"}
        </button>
        {notice && <p role="status" className="text-sm text-berry">{notice}</p>}
        {send.error && <p role="alert" className="text-sm text-destructive">{send.error.message}</p>}
      </div>

      {secrets.isLoading ? <p className="text-sm text-muted-foreground">Finding your little notes…</p> : secrets.error ? <p role="alert" className="text-sm text-destructive">{secrets.error.message}</p> : rows.length ? (
        <div className="space-y-3">
          {rows.map(secret => {
            const mine = secret.recipient_id !== userId;
            const locked = !mine && Boolean(secret.reveal_at) && new Date(secret.reveal_at!).getTime() > now;
            const opened = Boolean(secret.opened_at);
            return (
              <article key={secret.id} className="rounded-2xl border bg-background/80 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>{mine ? (secret.anonymous ? "A mysterious little note" : "A note from you") : "A note from your person"}</span>
                  <span>{mine ? (opened ? "Opened" : "Delivered") : (opened ? "You opened this" : "Waiting to be opened")}</span>
                </div>
                <h4 className="mt-2 text-lg font-semibold">{locked ? "A secret, for later…" : secret.title ?? "A little secret"}</h4>
                {locked ? (
                  <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground"><LockKeyhole size={15}/> This note opens on {new Date(secret.reveal_at!).toLocaleString()}.</p>
                ) : (
                  <details className="mt-2" onToggle={e => { if (e.currentTarget.open && !mine && !opened) markOpened.mutate(secret.id); }}>
                    <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-berry"><Unlock size={15}/> {mine ? "Open your secret" : "View the note"}</summary>
                    <p className="mt-3 whitespace-pre-wrap rounded-xl bg-violet-50/70 p-4 font-serif leading-relaxed">{secret.body ?? "This note is still sealed until its reveal date."}</p>
                  </details>
                )}
                {mine && <button onClick={() => remove.mutate(secret.id)} disabled={remove.isPending} className="mt-3 text-xs text-muted-foreground hover:text-destructive">Remove this note</button>}
              </article>
            );
          })}
        </div>
      ) : <div className="rounded-2xl border border-dashed p-5 text-center text-sm text-muted-foreground"><Sparkles className="mx-auto mb-2" size={20}/>No secrets yet. Sometimes the sweetest thing is a message saved for later. ♡</div>}
    </section>
  );
}

export function SharedSecretsRoom({userId}:{userId:string}) {
  const connection=useQuery({queryKey:["little-things-secrets-connection",userId],queryFn:async()=>{
    const {data,error}=await (supabase as any).from("little_things_connections").select("id,inviter_id,invitee_id,status").or("inviter_id.eq."+userId+",invitee_id.eq."+userId).eq("status","accepted").limit(1).maybeSingle();
    if(error)throw error;return data as {id:string;inviter_id:string;invitee_id:string|null;status:string}|null;
  }});
  if(connection.isLoading)return <p className="rounded-2xl border p-5 text-sm text-muted-foreground">Opening your little secret drawer…</p>;
  if(connection.error)return <p role="alert" className="rounded-2xl border p-5 text-sm text-destructive">{connection.error.message}</p>;
  if(!connection.data)return <section className="rounded-2xl border border-dashed p-6 text-center"><h2 className="text-2xl">Little Secrets ♡</h2><p className="mt-2 text-sm text-muted-foreground">Connect another account in the Together room first. Your secret notes are private to the two connected accounts.</p></section>;
  const partnerId=connection.data.inviter_id===userId?connection.data.invitee_id:connection.data.inviter_id;
  if(!partnerId)return null;
  return <SharedSecrets userId={userId} partnerId={partnerId} connectionId={connection.data.id}/>;
}
