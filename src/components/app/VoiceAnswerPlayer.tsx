import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, Volume2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

function stamp(value: number) {
  const seconds = Math.max(0, Math.floor(value));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function VoiceAnswerPlayer({ path, durationMs, background, accent, decoration, playerStyle = "waveform", maxWidth = 720 }: {
  path: string; durationMs: number; background: string; accent: string; decoration: string; playerStyle?: "waveform" | "bars" | "minimal"; maxWidth?: number;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [url, setUrl] = useState("");
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(durationMs / 1000);
  const [speed, setSpeed] = useState(1);
  const bars = useMemo(() => Array.from({ length: 42 }, (_, i) => 18 + ((i * 17 + 11) % 66)), []);
  useEffect(() => {
    let active = true;
    supabase.storage.from("little-things-personal-voice").createSignedUrl(path, 3600)
      .then(({ data, error }) => { if (active && !error && data?.signedUrl) setUrl(data.signedUrl); });
    return () => { active = false; };
  }, [path]);
  useEffect(() => { if (audio.current) audio.current.playbackRate = speed; }, [speed, url]);
  const seek = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!audio.current || !duration) return;
    const rect = event.currentTarget.getBoundingClientRect();
    audio.current.currentTime = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)) * duration;
  };
  const toggle = async () => {
    if (!audio.current || !url) return;
    if (playing) { audio.current.pause(); setPlaying(false); }
    else { await audio.current.play(); setPlaying(true); }
  };
  return <div className="w-full rounded-2xl border border-black/5 p-3 shadow-sm" style={{ backgroundColor: background, color: "#493443", maxWidth }}>
    <audio ref={audio} src={url || undefined} preload="metadata" onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)} onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || durationMs / 1000)} onEnded={() => { setPlaying(false); setCurrent(0); }} />
    <div className="flex items-center gap-3">
      <button type="button" aria-label={playing ? "Pause voice message" : "Play voice message"} onClick={toggle} disabled={!url} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-white shadow-sm disabled:opacity-50" style={{ backgroundColor: accent }}>{playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}</button>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center justify-between gap-2"><span className="text-xs font-bold">{decoration} Voice message</span><span className="text-[11px] tabular-nums">{stamp(current)} / {stamp(duration)}</span></div>
        <div role="slider" aria-label="Seek voice message" aria-valuemin={0} aria-valuemax={Math.round(duration)} aria-valuenow={Math.round(current)} tabIndex={0} onClick={seek} onKeyDown={(e) => { if (e.key === "ArrowRight" && audio.current) audio.current.currentTime = Math.min(duration, current + 5); if (e.key === "ArrowLeft" && audio.current) audio.current.currentTime = Math.max(0, current - 5); }} className="flex h-7 cursor-pointer items-center gap-[2px] outline-none" >
          {playerStyle === "minimal" ? <span className="relative h-1 flex-1 overflow-hidden rounded-full" style={{backgroundColor:`${accent}35`}}><span className="absolute inset-y-0 left-0 rounded-full" style={{width:`${Math.min(100,current/Math.max(duration,1)*100)}%`,backgroundColor:accent}} /></span> : bars.map((height, index) => <span key={index} className={`min-w-0 flex-1 rounded-full ${playerStyle === "bars" ? "max-w-[5px]" : ""}`} style={{ height: `${playerStyle === "bars" ? Math.max(18,height*.72) : height}%`, backgroundColor: (index / bars.length) <= current / Math.max(duration, 1) ? accent : `${accent}55` }} />)}
        </div>
      </div>
      <button type="button" onClick={() => setSpeed((v) => v === 1 ? 1.5 : v === 1.5 ? 2 : 1)} className="rounded-full border border-black/10 px-2 py-1 text-[11px] font-bold">{speed}×</button>
    </div>
    {!url && <p className="mt-1 text-[11px] opacity-70"><Volume2 className="mr-1 inline" size={12} />Preparing private audio…</p>}
  </div>;
}
