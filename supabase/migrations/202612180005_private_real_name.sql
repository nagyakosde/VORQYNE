-- Valódi név privát tárolása: NEM a nyilvános profiles táblában,
-- mert az mindenki számára olvasható. Ez a tábla csak a tulajdonosnak
-- (és owner moderációs ellenőrzéshez) érhető el, másoknak nem jelenik meg.
create table if not exists public.profile_private (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  real_name text not null check (char_length(real_name) between 5 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profile_private enable row level security;

drop policy if exists "Own private profile read" on public.profile_private;
create policy "Own private profile read" on public.profile_private
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Own private profile insert" on public.profile_private;
create policy "Own private profile insert" on public.profile_private
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Own private profile update" on public.profile_private;
create policy "Own private profile update" on public.profile_private
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Owner private profile read" on public.profile_private;
create policy "Owner private profile read" on public.profile_private
  for select to authenticated using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'owner')
  );

grant select, insert, update on public.profile_private to authenticated;

-- Regisztrációkor a privát metadata alapján töltjük fel (e-mail megerősítés előtt is).
create or replace function public.handle_new_user_private()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_real_name text := nullif(trim(coalesce(new.raw_user_meta_data->>'real_name_private','')), '');
begin
  if v_real_name is not null and char_length(v_real_name) between 5 and 80 then
    insert into public.profile_private(user_id, real_name)
    values (new.id, v_real_name)
    on conflict (user_id) do update set real_name = excluded.real_name, updated_at = now();
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_private on auth.users;
create trigger on_auth_user_created_private
  after insert on auth.users
  for each row execute function public.handle_new_user_private();

-- Korábban regisztrált, metadata-val rendelkező felhasználók pótlása.
insert into public.profile_private(user_id, real_name)
select u.id, trim(u.raw_user_meta_data->>'real_name_private')
from auth.users u
join public.profiles p on p.id = u.id
where nullif(trim(coalesce(u.raw_user_meta_data->>'real_name_private','')), '') is not null
  and char_length(trim(u.raw_user_meta_data->>'real_name_private')) between 5 and 80
on conflict (user_id) do nothing;
