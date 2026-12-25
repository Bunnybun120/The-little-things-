-- Shared daily answers can use mutual reveal: neither participant sees the
-- other's shared answer until both have chosen to share their own.
alter table public.little_things_daily_prompts
  add column if not exists mutual_reveal boolean not null default true;

create or replace function public.can_view_little_things_daily_answer(p_prompt_id uuid)
returns boolean
language sql
security definer
set search_path = public, pg_temp
set row_security = off
stable
as $$
  select exists (
    select 1
    from public.little_things_daily_prompts p
    join public.little_things_connections c on c.id = p.connection_id
    where p.id = p_prompt_id
      and c.status = 'accepted'
      and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
      and (
        p.mutual_reveal = false
        or exists (
          select 1
          from public.little_things_daily_answers own_answer
          where own_answer.prompt_id = p.id
            and own_answer.user_id = (select auth.uid())
            and own_answer.visibility = 'shared'
        )
      )
  );
$$;

revoke all on function public.can_view_little_things_daily_answer(uuid) from public, anon;
grant execute on function public.can_view_little_things_daily_answer(uuid) to authenticated;

drop policy if exists "owners and permitted partner read daily answers" on public.little_things_daily_answers;
create policy "owners and mutually permitted partner read daily answers"
on public.little_things_daily_answers for select to authenticated
using (
  user_id = (select auth.uid())
  or (
    visibility = 'shared'
    and public.can_view_little_things_daily_answer(prompt_id)
  )
);

revoke update on public.little_things_daily_prompts from public, anon, authenticated;
grant update (mutual_reveal) on public.little_things_daily_prompts to authenticated;
drop policy if exists "connected people update daily prompt reveal mode" on public.little_things_daily_prompts;
create policy "connected people update daily prompt reveal mode"
on public.little_things_daily_prompts for update to authenticated
using (
  exists (
    select 1 from public.little_things_connections c
    where c.id = connection_id and c.status = 'accepted'
      and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
  )
)
with check (
  exists (
    select 1 from public.little_things_connections c
    where c.id = connection_id and c.status = 'accepted'
      and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
  )
);
