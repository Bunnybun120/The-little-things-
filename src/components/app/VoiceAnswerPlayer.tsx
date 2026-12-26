import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, Volume2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { colorPaintStyle } from "@/lib/color-style";

function stamp(value: number) {
  const seconds = Math.max(0, Math.floor(value));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function VoiceAnswerPlayer({ path, durationMs, background, accent, decoration, playerStyle = "waveform", maxWidth = 720 }: {
  path: string; durationMs: number; background: string; accent: string; decoration: string; playerStyle?: "waveform" | "bars" | "minimal"; maxWidth?: number;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [retryCount, setRetryCount] = useState(0);
  const [error, setError] = useState("");
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(durationMs / 1000);
  const [speed, setSpeed] = useState(1);
  const bars = useMemo(() => Array.from({ length: 42 }, (_, i) => 18 + ((i * 17 + 11) % 66)), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setUrl("");
    setPlaying(false);
    setCurrent(0);
    supabase.storage.from("little-things-personal-voice").createSignedUrl(path, 3600)
      .then(({ data, error: signedUrlError }) => {
        if (!active) return;
        if (signedUrlError || !data?.signedUrl) {
          setError("This voice message could not be opened. Try refreshing the conversation.");
          return;
        }
        setUrl(data.signedUrl);
      })
      .catch(() => {
        if (active) setError("This voice message could not be loaded. Check your connection and try again.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [path, retryCount]);

  useEffect(() => { if (audio.current) audio.current.playbackRate = speed; }, [speed, url]);

  const seekTo = (next: number) => {
    if (!audio.current || !Number.isFinite(duration) || duration <= 0) return;
    audio.current.currentTime = Math.max(0, Math.min(duration, next));
    setCurrent(audio.current.currentTime);
  };
  const seek = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!audio.current || !duration) return;
    const rect = event.currentTarget.getBoundingClientRect();
    seekTo(Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)) * duration);
  };
  const toggle = async () => {
    if (!audio.current || !url) return;
    if (!audio.current.paused) {
      audio.current.pause();
      return;
    }
    try {
      await audio.current.play();
      setError("");
    } catch {
      setPlaying(false);
      setError("Playback could not start. Tap play to try again.");
    }
  };
  const handleSeekKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") { event.preventDefault(); seekTo(current + 5); }
    if (event.key === "ArrowLeft") { event.preventDefault(); seekTo(current - 5); }
    if (event.key === "Home") { event.preventDefault(); seekTo(0); }
    if (event.key === "End") { event.preventDefault(); seekTo(duration); }
    if (event.key === " " || event.key === "Enter") { event.preventDefault(); void toggle(); }
  };

  return <div className="w-full min-w-0 rounded-2xl border border-black/5 p-3 shadow-sm" style={{ ...colorPaintStyle(background), color: "#493443", width: "100%", maxWidth: `min(100%, ${Math.max(240, maxWidth)}px)` }}>
    <audio ref={audio} src={url || undefined} preload="metadata"
      onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
      onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || durationMs / 1000)}
      onPlay={() => setPlaying(true)}
      onPause={() => setPlaying(false)}
      onEnded={() => { setPlaying(false); setCurrent(0); }}
      onError={() => { setPlaying(false); setError("The audio file could not be played. It may have expired or been moved."); }}
    />
    <div className="flex min-w-0 items-center gap-3">
      <button type="button" aria-label={playing ? "Pause voice message" : "Play voice message"} onClick={() => void toggle()} disabled={!url || Boolean(error)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-white shadow-sm disabled:opacity-50" style={colorPaintStyle(accent)}>{playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}</button>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center justify-between gap-2"><span className="truncate text-xs font-bold">{decoration} Voice message</span><span className="shrink-0 text-[11px] tabular-nums">{stamp(current)} / {stamp(duration)}</span></div>
        <div role="slider" aria-label="Seek voice message" aria-valuemin={0} aria-valuemax={Math.round(duration)} aria-valuenow={Math.round(current)} aria-valuetext={`${stamp(current)} of ${stamp(duration)}`} aria-disabled={!url} tabIndex={url ? 0 : -1} onClick={seek} onKeyDown={handleSeekKey} className="flex h-7 min-w-0 cursor-pointer items-center gap-[2px] rounded outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
          {playerStyle === "minimal" ? <span className="relative h-1 flex-1 overflow-hidden rounded-full" style={{...colorPaintStyle(accent),opacity:.25}}><span className="absolute inset-y-0 left-0 rounded-full" style={{width:`${Math.min(100,current/Math.max(duration,1)*100)}%`,...colorPaintStyle(accent)}} /></span> : bars.map((height, index) => <span key={index} className={`min-w-0 flex-1 rounded-full ${playerStyle === "bars" ? "max-w-[5px]" : ""}`} style={{ height: `${playerStyle === "bars" ? Math.max(18,height*.72) : height}%`, ...colorPaintStyle(accent), opacity: (index / bars.length) <= current / Math.max(duration, 1) ? 1 : .42 }} />)}
        </div>
      </div>
      <button type="button" aria-label={`Playback speed ${speed} times. Change speed`} onClick={() => setSpeed((v) => v === 1 ? 1.5 : v === 1.5 ? 2 : 1)} className="shrink-0 rounded-full border border-black/10 px-2 py-1 text-[11px] font-bold">{speed}×</button>
    </div>
    {loading && <p className="mt-1 text-[11px] opacity-70"><Volume2 className="mr-1 inline" size={12} />Preparing private audio…</p>}
    {error && <div role="alert" className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs leading-relaxed"><span>{error}</span>{!url && <button type="button" onClick={() => setRetryCount((count) => count + 1)} disabled={loading} className="rounded-full border border-current/30 px-3 py-1 font-semibold disabled:opacity-50">Try again</button>}</div>}
  </div>;
}
