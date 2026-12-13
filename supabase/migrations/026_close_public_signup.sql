-- Closes public signup. This trigger blocks every insert into auth.users,
-- including accounts created with the admin API (auth.admin.createUser).
-- Drop the trigger to reopen signups:
--   drop trigger if exists block_public_signup on auth.users;

create or replace function public.block_public_signup()
returns trigger language plpgsql security definer set search_path = ''
as $$ begin raise exception 'Signups are closed for now' using errcode = 'P0001'; end; $$;
revoke all on function public.block_public_signup() from public, anon, authenticated;
drop trigger if exists block_public_signup on auth.users;
create trigger block_public_signup before insert on auth.users for each row execute function public.block_public_signup();
