import { useRef, useState } from "react";
import { Mic, Square, Upload, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export function VoiceMessageComposer({connectionId,userId,onUploaded,personal=false}:{connectionId:string;userId:string;onUploaded:(path:string,durationMs:number)=>void;personal?:boolean}){
  const recorder=useRef<MediaRecorder|null>(null);
  const chunks=useRef<Blob[]>([]);
  const startedAt=useRef(0);
  const [recording,setRecording]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [duration,setDuration]=useState(0);
  const [preview,setPreview]=useState<string|null>(null);
  const [blob,setBlob]=useState<Blob|null>(null);
  const [path,setPath]=useState("");
  const start=async()=>{
    setError("");
    try{
      if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==="undefined") throw new Error("Voice recording isn't supported in this browser. You can still send a written reply.");
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      const mime=["audio/webm;codecs=opus","audio/webm","audio/mp4","audio/ogg"].find(t=>MediaRecorder.isTypeSupported(t));
      const media=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);
      chunks.current=[];
      media.ondataavailable=e=>{if(e.data.size)chunks.current.push(e.data);};
      media.onstop=()=>{
        stream.getTracks().forEach(t=>t.stop());
        const file=new Blob(chunks.current,{type:media.mimeType||"audio/webm"});
        setBlob(file);setDuration(Math.max(1,Date.now()-startedAt.current));setPreview(URL.createObjectURL(file));setRecording(false);
      };
      recorder.current=media;startedAt.current=Date.now();media.start();setRecording(true);
    }catch(e){setError(e instanceof Error?e.message:"Couldn't access the microphone.");}
  };
  const stop=()=>{if(recorder.current?.state==="recording")recorder.current.stop();};
  const upload=async()=>{
    if(!blob)return;
    setBusy(true);setError("");
    try{
      const ext=blob.type.includes("mp4")?"m4a":blob.type.includes("ogg")?"ogg":blob.type.includes("mpeg")?"mp3":"webm";
      const bucket=personal?"little-things-personal-voice":"little-things-voice";
      const filePath=personal?`${userId}/${crypto.randomUUID()}.${ext}`:`${connectionId}/${userId}/${crypto.randomUUID()}.${ext}`;
      const {error:uploadError}=await supabase.storage.from(bucket).upload(filePath,blob,{contentType:(blob.type||"audio/webm").split(";")[0],upsert:false});
      if(uploadError)throw uploadError;
      setPath(filePath);onUploaded(filePath,duration);setBlob(null);setPreview(null);
    }catch(e){setError(e instanceof Error?e.message:"Voice message upload failed.");}
    finally{setBusy(false);}
  };
  const clear=()=>{if(preview)URL.revokeObjectURL(preview);setPreview(null);setBlob(null);setPath("");setDuration(0);};
  return <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed p-3">
    {!recording&&!blob&&!path&&<button type="button" onClick={start} className="inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-semibold"><Mic size={16}/> Record a voice message</button>}
    {recording&&<button type="button" onClick={stop} className="inline-flex items-center gap-2 rounded-full bg-rose-600 px-3 py-2 text-sm font-semibold text-white"><Square size={14}/> Stop recording</button>}
    {blob&&preview&&<><audio controls src={preview} className="h-9 max-w-full"/><button type="button" onClick={upload} disabled={busy} className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground"><Upload size={14}/>{busy?"Uploading…":"Attach voice"}</button><button type="button" onClick={clear} disabled={busy} aria-label="Discard recording" className="rounded-full border p-2"><X size={14}/></button></>}
    {path&&<span className="text-sm font-semibold text-emerald-700">♡ Voice message attached ({Math.round(duration/1000)}s)</span>}
    {recording&&<span className="text-sm text-rose-600">Recording… speak naturally, then stop.</span>}
    {error&&<p role="alert" className="w-full text-xs text-destructive">{error}</p>}
  </div>;
}
