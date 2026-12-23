alter table public.answers
  add column if not exists voice_path text,
  add column if not exists voice_duration_ms integer,
  add column if not exists voice_color text not null default '#f7dce8',
  add column if not exists voice_accent text not null default '#b85c83',
  add column if not exists voice_decoration text not null default '♡';
