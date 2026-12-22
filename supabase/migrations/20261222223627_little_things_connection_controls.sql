grant update(status) on public.little_things_connections to authenticated;
drop policy if exists "participants can disconnect their little things connection" on public.little_things_connections;
create policy "participants can disconnect their little things connection" on public.little_things_connections for update to authenticated
using ((select auth.uid()) in (inviter_id,invitee_id) and status='accepted')
with check ((select auth.uid()) in (inviter_id,invitee_id) and status='revoked');
create or replace function public.create_little_things_invite()
returns text language plpgsql security definer set search_path=''
as $$
declare v_code text;
begin
 if auth.uid() is null then raise exception 'Sign in before creating an invite.'; end if;
 if exists(select 1 from public.little_things_connections c where c.status='accepted' and auth.uid() in (c.inviter_id,c.invitee_id)) then
  raise exception 'This account is already connected. Disconnect first to pair with someone else.';
 end if;
 loop
  v_code:=upper(encode(extensions.gen_random_bytes(6),'hex'));
  exit when not exists(select 1 from public.little_things_connections c where c.invite_code=v_code);
 end loop;
 insert into public.little_things_connections(inviter_id,invite_code) values(auth.uid(),v_code);
 return v_code;
end;
$$;
revoke all on function public.create_little_things_invite() from public,anon;
grant execute on function public.create_little_things_invite() to authenticated;
create or replace function public.accept_little_things_invite(p_code text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_partner uuid;
begin
 if auth.uid() is null then raise exception 'Sign in before accepting an invite.'; end if;
 if exists(select 1 from public.little_things_connections c where c.status='accepted' and auth.uid() in (c.inviter_id,c.invitee_id)) then
  raise exception 'This account is already connected. Disconnect first to accept another invite.';
 end if;
 update public.little_things_connections c set invitee_id=auth.uid(),status='accepted',accepted_at=now()
 where c.invite_code=upper(trim(p_code)) and c.status='pending' and c.invitee_id is null
  and c.inviter_id<>auth.uid() and c.created_at>now()-interval '30 days'
  and not exists(select 1 from public.little_things_connections active where active.status='accepted'
   and (c.inviter_id in (active.inviter_id,active.invitee_id) or auth.uid() in (active.inviter_id,active.invitee_id)))
 returning c.inviter_id into v_partner;
 if v_partner is null then raise exception 'That invite is invalid, expired, already used, or belongs to an account that is already connected.'; end if;
 return v_partner;
end;
$$;
revoke all on function public.accept_little_things_invite(text) from public,anon;
grant execute on function public.accept_little_things_invite(text) to authenticated;
drop policy if exists "both connected people read answer reactions" on public.little_things_answer_reactions;
create policy "both connected people read answer reactions" on public.little_things_answer_reactions for select to authenticated
using (exists(select 1 from public.little_things_connections c where c.status='accepted'
 and ((c.inviter_id=reactor_id and c.invitee_id=answer_owner_id) or (c.invitee_id=reactor_id and c.inviter_id=answer_owner_id))
 and (select auth.uid()) in (reactor_id,answer_owner_id)));
