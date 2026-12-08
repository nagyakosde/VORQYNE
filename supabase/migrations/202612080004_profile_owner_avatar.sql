-- VORQYNE profile, username availability, avatar storage and owner role foundation.
alter table public.profiles
  add column if not exists role text not null default 'member';

alter table public.profiles
  drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('member','owner','admin','moderator'));

create unique index if not exists profiles_username_ci_unique
  on public.profiles (lower(username))
  where username is not null;

create or replace function public.vorqyne_username_available(p_username text, p_user_id uuid default null)
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select
    p_username is not null
    and char_length(trim(p_username)) between 3 and 24
    and trim(p_username) ~ '^[A-Za-z0-9_]+$'
    and not exists (
      select 1 from public.profiles p
      where lower(p.username) = lower(trim(p_username))
        and (p_user_id is null or p.id <> p_user_id)
    );
$$;
revoke all on function public.vorqyne_username_available(text,uuid) from public;
grant execute on function public.vorqyne_username_available(text,uuid) to anon, authenticated;

-- Keep role changes server-controlled. A user may edit their own profile,
-- but cannot promote themselves to owner/admin through the client API.
create or replace function public.protect_vorqyne_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and auth.uid() = old.id then
    new.role := old.role;
  end if;
  return new;
end;
$$;
drop trigger if exists profiles_protect_role on public.profiles;
create trigger profiles_protect_role
before update on public.profiles
for each row execute function public.protect_vorqyne_profile_role();

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('avatars','avatars',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public=excluded.public,
  file_size_limit=excluded.file_size_limit,
  allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "Public can view VORQYNE avatars" on storage.objects;
create policy "Public can view VORQYNE avatars"
on storage.objects for select
using (bucket_id='avatars');

drop policy if exists "Users upload own VORQYNE avatar" on storage.objects;
create policy "Users upload own VORQYNE avatar"
on storage.objects for insert to authenticated
with check (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);

drop policy if exists "Users update own VORQYNE avatar" on storage.objects;
create policy "Users update own VORQYNE avatar"
on storage.objects for update to authenticated
using (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text)
with check (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);

drop policy if exists "Users delete own VORQYNE avatar" on storage.objects;
create policy "Users delete own VORQYNE avatar"
on storage.objects for delete to authenticated
using (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
