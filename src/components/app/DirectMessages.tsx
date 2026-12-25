/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowDown, MessageCircle, Search, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type Connection = { id: string; inviter_id: string; invitee_id: string | null };
type DirectMessage = {
  id: string;
  connection_id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
};

export function DirectMessages({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState("");
  const [messageSearch, setMessageSearch] = useState("");
  const bottom = useRef<HTMLDivElement>(null);
  const connection = useQuery({
    queryKey: ["lt-direct-message-connection", userId],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("little_things_connections")
        .select("id,inviter_id,invitee_id")
        .or(`inviter_id.eq.${userId},invitee_id.eq.${userId}`)
        .eq("status", "accepted")
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data as Connection | null;
    },
  });
  const partnerId = connection.data
    ? connection.data.inviter_id === userId
      ? connection.data.invitee_id
      : connection.data.inviter_id
    : null;
  const messages = useQuery({
    queryKey: ["lt-direct-messages", connection.data?.id],
    enabled: Boolean(connection.data?.id),
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("little_things_direct_messages")
        .select("id,connection_id,sender_id,recipient_id,body,created_at,read_at")
        .eq("connection_id", connection.data!.id)
        .order("created_at", { ascending: false })
        .limit(300);
      if (error) throw error;
      return ((data ?? []) as DirectMessage[]).reverse();
    },
  });
  const ordered = useMemo(() => messages.data ?? [], [messages.data]);
  const visibleMessages = useMemo(() => {
    const term = messageSearch.trim().toLocaleLowerCase();
    return term ? ordered.filter(message => message.body.toLocaleLowerCase().includes(term)) : ordered;
  }, [ordered, messageSearch]);

  useEffect(() => {
    if (!connection.data?.id) return;
    const channel = supabase
      .channel("lt-direct-messages-" + connection.data.id)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "little_things_direct_messages",
        filter: "connection_id=eq." + connection.data.id,
      }, () => {
        void queryClient.invalidateQueries({ queryKey: ["lt-direct-messages", connection.data!.id] });
      })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [connection.data?.id, queryClient]);

  useEffect(() => {
    if (!connection.data?.id || !ordered.some(message => message.recipient_id === userId && !message.read_at)) return;
    void (supabase as any)
      .from("little_things_direct_messages")
      .update({ read_at: new Date().toISOString() })
      .eq("connection_id", connection.data.id)
      .eq("recipient_id", userId)
      .is("read_at", null)
      .then(({ error }: { error: { message: string } | null }) => {
        if (error) setNotice("Messages loaded, but read receipts couldn't be updated.");
        else { void queryClient.invalidateQueries({ queryKey: ["lt-direct-messages", connection.data!.id] }); void queryClient.invalidateQueries({ queryKey: ["lt-hub-direct-message-notifications", userId] }); }
      });
  }, [connection.data?.id, ordered, queryClient, userId]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [ordered.length]);

  const send = useMutation({
    mutationFn: async (body: string) => {
      if (!connection.data?.id || !partnerId) throw new Error("Connect your person before sending a message.");
      const { error } = await (supabase as any).from("little_things_direct_messages").insert({
        connection_id: connection.data.id,
        sender_id: userId,
        recipient_id: partnerId,
        body,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setDraft("");
      setNotice("Your message has been sent. ♡");
      void queryClient.invalidateQueries({ queryKey: ["lt-direct-messages", connection.data?.id] });
    },
    onError: (error: Error) => setNotice(error.message || "Your message couldn't be sent. Please try again."),
  });

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = draft.trim();
    if (!body || send.isPending) return;
    setNotice("");
    send.mutate(body);
  };

  if (connection.isLoading) return <main className="mx-auto max-w-4xl p-8 text-center text-muted-foreground">Opening your private inbox…</main>;
  if (connection.error) return <main className="mx-auto max-w-4xl p-8"><p role="alert" className="rounded-xl border border-destructive/30 p-4 text-sm text-destructive">Your connection couldn't be checked: {connection.error.message}</p></main>;
  if (!connection.data || !partnerId) return <main className="mx-auto max-w-3xl space-y-5 px-4 py-8 md:px-8">
    <header className="rounded-3xl border border-rose-200/70 bg-gradient-to-br from-rose-50 via-background to-violet-50 p-6 md:p-9">
      <MessageCircle size={26} className="text-primary"/>
      <p className="mt-3 font-hand text-lg text-rose-700">a quiet place for the words between you</p>
      <h1 className="mt-2 font-serif text-4xl text-rose-950">Your private inbox ♡</h1>
      <p className="mt-3 max-w-xl text-sm leading-7 text-slate-700">Private messages are available after another person accepts your connection. Your inbox is not public, and only the two connected accounts can read it.</p>
    </header>
    <section className="rounded-2xl border bg-card p-5">
      <h2 className="font-semibold">Start with a connection</h2>
      <p className="mt-2 text-sm text-muted-foreground">Create an invite or accept the code someone shared with you. Your messages will appear here once you're connected.</p>
      <Link to="/keeps" search={{ tab: "together" }} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">Open your connection space <ArrowDown size={15}/></Link>
    </section>
  </main>;

  return <main className="mx-auto flex w-full max-w-5xl flex-col px-3 py-5 md:px-8 md:py-8">
    <header className="mb-4 rounded-3xl border border-rose-200/70 bg-gradient-to-br from-rose-50 via-background to-violet-50 p-5 md:p-7">
      <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/80 text-primary"><MessageCircle size={21}/></span><div><p className="font-hand text-sm text-rose-700">just between the two of you</p><h1 className="font-serif text-3xl text-rose-950">Private messages ♡</h1></div></div>
      <p className="mt-3 text-sm text-slate-700">A private conversation with your connected person. Messages are visible only to the two accounts in this connection.</p>
    </header>
    <section aria-label="Private conversation" className="flex min-h-[58vh] min-w-0 w-full flex-col overflow-hidden rounded-3xl border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 md:px-5">
        <div><b className="text-sm">Your connected person</b><p className="text-xs text-muted-foreground">Private conversation · connected accounts only</p></div>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">Connected</span>
      </div>
      <label className="flex items-center gap-2 border-b bg-background/70 px-4 py-2.5 md:px-5">
        <Search size={16} className="shrink-0 text-muted-foreground"/>
        <span className="sr-only">Search conversation</span>
        <input value={messageSearch} onChange={event=>setMessageSearch(event.target.value)} placeholder="Search this conversation…" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"/>
        {messageSearch && <button type="button" onClick={()=>setMessageSearch("")} className="text-xs font-semibold text-primary">Clear</button>}
      </label>
      <div className="flex-1 space-y-3 overflow-y-auto p-3 md:p-5" aria-live="polite">
        {messages.isLoading ? <p className="py-10 text-center text-sm text-muted-foreground">Loading your messages…</p>
          : messages.error ? <div role="alert" className="rounded-xl border border-destructive/30 p-4 text-sm text-destructive">Messages couldn't be loaded. {messages.error.message}<button type="button" onClick={()=>void messages.refetch()} className="ml-2 underline">Try again</button></div>
          : visibleMessages.length ? visibleMessages.map(message => {
            const mine = message.sender_id === userId;
            return <article key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[min(88%,620px)] rounded-2xl px-4 py-3 shadow-sm ${mine ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md border bg-background"}`}>
                <p className="whitespace-pre-wrap break-words text-sm leading-6">{message.body}</p>
                <div className={`mt-2 flex items-center justify-end gap-2 text-[10px] ${mine ? "text-primary-foreground/75" : "text-muted-foreground"}`}>
                  <time dateTime={message.created_at}>{new Date(message.created_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</time>
                  {mine && <span>{message.read_at ? "Seen" : "Sent"}</span>}
                </div>
              </div>
            </article>;
          })
          : messageSearch ? <div className="mx-auto max-w-sm py-14 text-center"><h2 className="font-serif text-xl">No messages found</h2><p className="mt-2 text-sm text-muted-foreground">Try another word or clear your search.</p></div>
          : <div className="mx-auto max-w-sm py-14 text-center"><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-secondary text-primary"><MessageCircle size={24}/></span><h2 className="mt-4 font-serif text-xl">A fresh little conversation</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Send the first hello, share a thought, or leave a tiny note for later.</p></div>}
        <div ref={bottom}/>
      </div>
      <form onSubmit={submit} className="border-t bg-background/80 p-3 md:p-4">
        <label htmlFor="direct-message-draft" className="sr-only">Write a private message</label>
        <div className="flex items-end gap-2">
          <textarea id="direct-message-draft" value={draft} onChange={event=>setDraft(event.target.value)} maxLength={8000} rows={2} placeholder="Write something to your person…" className="max-h-40 min-h-12 flex-1 resize-y rounded-2xl border bg-card px-4 py-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary" />
          <button type="submit" disabled={!draft.trim()||send.isPending} className="inline-flex h-12 shrink-0 items-center gap-2 rounded-2xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"><Send size={16}/><span className="hidden sm:inline">{send.isPending?"Sending…":"Send"}</span></button>
        </div>
        <div className="mt-2 flex items-center justify-between gap-3"><p className="text-[11px] text-muted-foreground">Up to 8,000 characters · private to your connection</p><p className="text-[11px] tabular-nums text-muted-foreground">{draft.length}/8,000</p></div>
        {notice && <p role="status" className="mt-2 text-xs text-muted-foreground">{notice}</p>}
      </form>
    </section>
  </main>;
}
