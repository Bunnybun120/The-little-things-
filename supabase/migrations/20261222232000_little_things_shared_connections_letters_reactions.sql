create table if not exists public.little_things_connections (
  id uuid primary key default gen_random_uuid(),
  inviter_id uuid not null references auth.users(id) on delete cascade,
  invitee_id uuid references auth.users(id) on delete cascade,
  invite_code text not null unique,
  status text not null default 'pending' check (status in ('pending','accepted','revoked')),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  constraint little_things_connections_not_self check (invitee_id is null or invitee_id <> inviter_id)
);
create index if not exists little_things_connections_inviter_idx on public.little_things_connections(inviter_id,status);
create index if not exists little_things_connections_invitee_idx on public.little_things_connections(invitee_id,status);
alter table public.little_things_connections enable row level security;
grant select on public.little_things_connections to authenticated;
create policy "participants read their little things connections" on public.little_things_connections for select to authenticated
using ((select auth.uid()) = inviter_id or (select auth.uid()) = invitee_id);

create or replace function public.create_little_things_invite()
returns text language plpgsql security definer set search_path = ''
as $$
declare v_code text;
begin
  if auth.uid() is null then raise exception 'Sign in before creating an invite.'; end if;
  loop
    v_code := upper(encode(extensions.gen_random_bytes(6), 'hex'));
    exit when not exists (select 1 from public.little_things_connections c where c.invite_code = v_code);
  end loop;
  insert into public.little_things_connections(inviter_id,invite_code) values (auth.uid(),v_code);
  return v_code;
end;
$$;
revoke all on function public.create_little_things_invite() from public,anon;
grant execute on function public.create_little_things_invite() to authenticated;

create or replace function public.accept_little_things_invite(p_code text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare v_partner uuid;
begin
  if auth.uid() is null then raise exception 'Sign in before accepting an invite.'; end if;
  update public.little_things_connections c
  set invitee_id=auth.uid(),status='accepted',accepted_at=now()
  where c.invite_code=upper(trim(p_code)) and c.status='pending' and c.invitee_id is null and c.inviter_id<>auth.uid()
  returning c.inviter_id into v_partner;
  if v_partner is null then raise exception 'That invite is invalid, expired, already used, or belongs to this account.'; end if;
  return v_partner;
end;
$$;
revoke all on function public.accept_little_things_invite(text) from public,anon;
grant execute on function public.accept_little_things_invite(text) to authenticated;

drop policy if exists "read own or admin answers" on public.answers;
create policy "read own admin or connected shared answers" on public.answers for select to authenticated
using (
  user_id=(select auth.uid())
  or (select has_role((select auth.uid()),'admin'::app_role))
  or (is_private=false and status='answered' and exists (
    select 1 from public.little_things_connections c where c.status='accepted'
    and ((c.inviter_id=(select auth.uid()) and c.invitee_id=answers.user_id)
      or (c.invitee_id=(select auth.uid()) and c.inviter_id=answers.user_id))
  ))
);

create table if not exists public.little_things_delivered_letters (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  open_when text not null default 'Just because',
  body text not null,
  reveal_at date,
  opened_at timestamptz,
  created_at timestamptz not null default now(),
  constraint little_things_letters_not_self check (sender_id<>recipient_id)
);
create index if not exists little_things_letters_recipient_idx on public.little_things_delivered_letters(recipient_id,created_at desc);
alter table public.little_things_delivered_letters enable row level security;
grant select,insert on public.little_things_delivered_letters to authenticated;
grant update(opened_at) on public.little_things_delivered_letters to authenticated;
create policy "sender and recipient read delivered letters" on public.little_things_delivered_letters for select to authenticated
using ((select auth.uid())=sender_id or (select auth.uid())=recipient_id);
create policy "connected sender delivers letters" on public.little_things_delivered_letters for insert to authenticated
with check (sender_id=(select auth.uid()) and exists (
  select 1 from public.little_things_connections c where c.status='accepted'
  and ((c.inviter_id=sender_id and c.invitee_id=recipient_id) or (c.invitee_id=sender_id and c.inviter_id=recipient_id))
));
create policy "recipient marks delivered letter opened" on public.little_things_delivered_letters for update to authenticated
using ((select auth.uid())=recipient_id) with check ((select auth.uid())=recipient_id);

create table if not exists public.little_things_answer_reactions (
  id uuid primary key default gen_random_uuid(),
  reactor_id uuid not null references auth.users(id) on delete cascade,
  answer_owner_id uuid not null references auth.users(id) on delete cascade,
  answer_id uuid not null references public.answers(id) on delete cascade,
  reaction text not null,
  created_at timestamptz not null default now(),
  constraint little_things_reactions_not_self check (reactor_id<>answer_owner_id),
  constraint little_things_reactions_unique unique(reactor_id,answer_id)
);
create index if not exists little_things_answer_reactions_owner_idx on public.little_things_answer_reactions(answer_owner_id,created_at desc);
alter table public.little_things_answer_reactions enable row level security;
grant select,insert,delete on public.little_things_answer_reactions to authenticated;
create policy "both connected people read answer reactions" on public.little_things_answer_reactions for select to authenticated
using ((select auth.uid())=reactor_id or (select auth.uid())=answer_owner_id);
create policy "connected person reacts to shared answer" on public.little_things_answer_reactions for insert to authenticated
with check (
  reactor_id=(select auth.uid())
  and exists (select 1 from public.answers a where a.id=answer_id and a.user_id=answer_owner_id and a.status='answered' and a.is_private=false)
  and exists (select 1 from public.little_things_connections c where c.status='accepted'
    and ((c.inviter_id=reactor_id and c.invitee_id=answer_owner_id) or (c.invitee_id=reactor_id and c.inviter_id=answer_owner_id)))
);
create policy "reactor removes own answer reaction" on public.little_things_answer_reactions for delete to authenticated
using ((select auth.uid())=reactor_id);
