-- Remove direct access to secret titles and bodies; the reveal-aware RPC is the only read path.
revoke select on public.little_things_secrets from anon, authenticated;
revoke select (id, connection_id, recipient_id, title, body, anonymous, reveal_at, opened_at, created_at)
  on public.little_things_secrets from authenticated;
grant select (id, connection_id, recipient_id, anonymous, reveal_at, opened_at, created_at)
  on public.little_things_secrets to authenticated;
