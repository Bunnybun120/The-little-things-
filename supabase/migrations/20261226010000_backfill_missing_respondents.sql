-- Backfill respondent rows for accounts that existed before the auth-user
-- trigger was installed or that missed its original trigger execution.
-- This is idempotent and preserves any existing respondent data.
insert into public.respondents (user_id, email)
select u.id, u.email
from auth.users as u
on conflict (user_id) do nothing;
