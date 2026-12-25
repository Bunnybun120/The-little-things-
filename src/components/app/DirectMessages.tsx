/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowDown, MessageCircle, Search, Send, Paperclip, X } from "lucide-react";
import { VoiceMessageComposer } from "@/components/keeps/VoiceMessageComposer";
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
  voice_path: string | null;
  voice_duration_ms: number | null;
  attachment_path: string | null;
  attachment_name: string | null;
  attachment_mime: string | null;
  attachment_size: number | null;
  voice_url?: string;
  attachment_url?: string;
};

export function DirectMessages({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState("");
  const [messageSearch, setMessageSearch] = useState("");
  const [voicePath, setVoicePath] = useState<string | null>(null);
  const [voiceDurationMs, setVoiceDurationMs] = useState<number | null>(null);
  const [voiceComposerKey, setVoiceComposerKey] = useState(0);
  const [attachment, setAttachment] = useState<{ path: string; name: string; mime: string; size: number } | null>(null);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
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
        .select("id,connection_id,sender_id,recipient_id,body,created_at,read_at,voice_path,voice_duration_ms,attachment_path,attachment_name,attachment_mime,attachment_size")
        .eq("connection_id", connection.data!.id)
        .order("created_at", { ascending: false })
        .limit(300);
      if (error) throw error;
      const rows = ((data ?? []) as DirectMessage[]).reverse();
      return Promise.all(rows.map(async message => {
        const voice = message.voice_path ? await supabase.storage.from("little-things-voice").createSignedUrl(message.voice_path, 3600) : null;
        const file = message.attachment_path ? await supabase.storage.from("little-things-shared-media").createSignedUrl(message.attachment_path, 3600) : null;
        return { ...message, voice_url: voice?.data?.signedUrl, attachment_url: file?.data?.signedUrl };
      }));
    },
  });
  const ordered = useMemo(() => messages.data ?? [], [messages.data]);
  const visibleMessages = useMemo(() => {
    const term = messageSearch.trim().toLocaleLowerCase();
    return term ? ordered.filter(message => message.body.toLocaleLowerCase().includes(term) || (message.attachment_name??"").toLocaleLowerCase().includes(term)) : ordered;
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
    mutationFn: async (payload: { body: string; voicePath: string | null; voiceDurationMs: number | null; attachment: { path: string; name: string; mime: string; size: number } | null }) => {
      if (!connection.data?.id || !partnerId) throw new Error("Connect your person before sending a message.");
      const { error } = await (supabase as any).from("little_things_direct_messages").insert({
        connection_id: connection.data.id,
        sender_id: userId,
        recipient_id: partnerId,
        body: payload.body,
        voice_path: payload.voicePath,
        voice_duration_ms: payload.voiceDurationMs,
        attachment_path: payload.attachment?.path ?? null,
        attachment_name: payload.attachment?.name ?? null,
        attachment_mime: payload.attachment?.mime ?? null,
        attachment_size: payload.attachment?.size ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setDraft("");
      setVoicePath(null);
      setVoiceDurationMs(null);
      setAttachment(null);
      setVoiceComposerKey(value=>value+1);
      setNotice("Your message has been sent. ♡");
      void queryClient.invalidateQueries({ queryKey: ["lt-direct-messages", connection.data?.id] });
    },
    onError: (error: Error) => setNotice(error.message || "Your message couldn't be sent. Please try again."),
  });

  const uploadAttachment = async (file?: File) => {
    if (!file || !connection.data?.id) return;
    const allowed = ["image/jpeg","image/png","image/webp","image/gif","video/mp4","video/webm","audio/webm","audio/mp4","audio/ogg"];
    if (!allowed.includes(file.type)) { setNotice("Choose an image, video, or audio file in a supported format."); return; }
    if (file.size < 1) { setNotice("That file is empty. Choose another attachment."); return; }
    if (file.size > 50 * 1024 * 1024) { setNotice("Attachments must be 50 MB or smaller."); return; }
    setUploadingAttachment(true); setNotice("");
    try {
      const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g,"") || "bin";
      const path = `${connection.data.id}/${userId}/${crypto.randomUUID()}.${extension}`;
      const { error } = await supabase.storage.from("little-things-shared-media").upload(path,file,{contentType:file.type,upsert:false});
      if (error) throw error;
      setAttachment({path,name:file.name,mime:file.type,size:file.size});
    } catch (error) { setNotice(error instanceof Error ? error.message : "The attachment couldn't be uploaded."); }
    finally { setUploadingAttachment(false); }
  };

  const removeVoice = async () => {
    if (voicePath) { const { error } = await supabase.storage.from("little-things-voice").remove([voicePath]); if (error) { setNotice(error.message); return; } }
    setVoicePath(null); setVoiceDurationMs(null); setVoiceComposerKey(value=>value+1);
  };
  const removeAttachment = async () => {
    if (attachment) { const { error } = await supabase.storage.from("little-things-shared-media").remove([attachment.path]); if (error) { setNotice(error.message); return; } }
    setAttachment(null);
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = draft.trim();
    if ((!body && !voicePath && !attachment) || send.isPending || uploadingAttachment) return;
    setNotice("");
    send.mutate({body,voicePath,voiceDurationMs,attachment});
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
                {message.body && <p className="whitespace-pre-wrap break-words text-sm leading-6">{message.body}</p>}
                {message.voice_path && (message.voice_url ? <div className="mt-2 min-w-[220px]"><audio controls src={message.voice_url} className="h-9 max-w-full"/><p className="mt-1 text-[10px] opacity-75">Voice note · {Math.max(1,Math.round((message.voice_duration_ms??0)/1000))}s</p></div> : <p className="mt-2 text-xs opacity-75">Voice note unavailable.</p>)}
                {message.attachment_path && message.attachment_url && (message.attachment_mime?.startsWith("image/") ? <a href={message.attachment_url} target="_blank" rel="noreferrer" className="mt-2 block"><img src={message.attachment_url} alt={message.attachment_name??"Shared image"} className="max-h-64 max-w-full rounded-xl object-contain"/></a> : message.attachment_mime?.startsWith("video/") ? <video controls src={message.attachment_url} className="mt-2 max-h-64 max-w-full rounded-xl"/> : message.attachment_mime?.startsWith("audio/") ? <audio controls src={message.attachment_url} className="mt-2 h-9 max-w-full"/> : <a href={message.attachment_url} target="_blank" rel="noreferrer" className="mt-2 block break-all text-xs underline">{message.attachment_name??"Open attachment"}</a>)}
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
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <VoiceMessageComposer key={voiceComposerKey} connectionId={connection.data.id} userId={userId} onUploaded={(path,duration)=>{setVoicePath(path);setVoiceDurationMs(duration);setNotice("Voice note attached. Add a note or send it when ready.");}} />
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-2 text-sm font-semibold"><Paperclip size={15}/>{uploadingAttachment?"Uploading…":"Attach file"}<input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,audio/webm,audio/mp4,audio/ogg" disabled={uploadingAttachment} onChange={event=>{void uploadAttachment(event.target.files?.[0]);event.target.value="";}}/></label>
        </div>
        {(voicePath||attachment)&&<div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-dashed p-2 text-xs">{voicePath&&<span className="inline-flex items-center gap-2 rounded-full bg-rose-50 px-3 py-1.5 text-rose-900">♡ Voice note · {Math.round((voiceDurationMs??0)/1000)}s<button type="button" aria-label="Remove voice note" onClick={()=>void removeVoice()}><X size={13}/></button></span>}{attachment&&<span className="inline-flex max-w-full items-center gap-2 rounded-full bg-violet-50 px-3 py-1.5 text-violet-900"><span className="max-w-[220px] truncate">{attachment.name}</span><button type="button" aria-label="Remove attachment" onClick={()=>void removeAttachment()}><X size={13}/></button></span>}</div>}
        <div className="mb-2 flex items-center gap-1.5">{["♡","🥹","😂","😘","✨"].map(emoji=><button key={emoji} type="button" aria-label={"Insert "+emoji} onClick={()=>setDraft(value=>value+emoji)} className="grid h-8 w-8 place-items-center rounded-full border text-sm hover:bg-secondary">{emoji}</button>)}</div>
        <div className="flex items-end gap-2">
          <textarea id="direct-message-draft" value={draft} onChange={event=>setDraft(event.target.value)} maxLength={8000} rows={2} placeholder="Write something to your person…" className="max-h-40 min-h-12 flex-1 resize-y rounded-2xl border bg-card px-4 py-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary" />
          <button type="submit" disabled={(!draft.trim()&&!voicePath&&!attachment)||send.isPending||uploadingAttachment} className="inline-flex h-12 shrink-0 items-center gap-2 rounded-2xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"><Send size={16}/><span className="hidden sm:inline">{send.isPending?"Sending…":"Send"}</span></button>
        </div>
        <div className="mt-2 flex items-center justify-between gap-3"><p className="text-[11px] text-muted-foreground">Text, voice notes and files · private to your connection</p><p className="text-[11px] tabular-nums text-muted-foreground">{draft.length}/8,000</p></div>
        {notice && <p role="status" className="mt-2 text-xs text-muted-foreground">{notice}</p>}
      </form>
    </section>
  </main>;
}
