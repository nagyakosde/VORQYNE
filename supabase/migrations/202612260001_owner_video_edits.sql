-- Ákos (@nagyakos, owner) beépített Movie videói valódi posts sorokként,
-- így cím/leírás, borítókép, láthatóság és törlés ugyanazzal a tulajdonosi
-- RLS-sel működik, mint a saját feltöltéseinél. Más felhasználó videóját
-- ez nem teszi módosíthatóvá.
alter table public.posts add column if not exists external_key text;
alter table public.posts add column if not exists thumbnail_url text;

create unique index if not exists posts_user_external_key_unique
  on public.posts(user_id, external_key)
  where external_key is not null;

insert into public.posts (user_id, media_url, media_type, caption, visibility, status, external_key)
select owner.id, seed.media_url, 'video', seed.caption, 'public', 'published', seed.external_key
from (select id from public.profiles where role = 'owner' order by created_at asc limit 1) owner
cross join (values
  ('vorqyne://movie-0', 'CREATE · CONNECT · INSPIRE', 'movie-0'),
  ('vorqyne://movie-1', 'VORQYNE · Éjszakai város', 'movie-1'),
  ('vorqyne://movie-2', 'VORQYNE · LIVE ének', 'movie-2'),
  ('vorqyne://movie-3', 'Nem számít, honnan jössz', 'movie-3')
) as seed(media_url, caption, external_key)
on conflict (user_id, external_key) where external_key is not null do nothing;

-- Követői láthatóság: nyilvános mindenkinek, followers csak követőnek,
-- private/removed csak a tulajdonosnak.
drop policy if exists "Public posts or own posts readable" on public.posts;
create policy "Public posts or own posts readable" on public.posts for select to anon,authenticated
using (
  auth.uid() = user_id
  or (
    status = 'published'
    and (
      visibility = 'public'
      or (
        visibility = 'followers'
        and exists (
          select 1 from public.follows f
          where f.follower_id = auth.uid() and f.following_id = posts.user_id
        )
      )
    )
  )
);

-- Módosítás/törlés továbbra is kizárólag a sor tulajdonosának.
drop policy if exists "Own posts update" on public.posts;
create policy "Own posts update" on public.posts for update to authenticated
using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Own posts delete" on public.posts;
create policy "Own posts delete" on public.posts for delete to authenticated
using (auth.uid() = user_id);

grant select on public.posts to anon,authenticated;
grant insert,update,delete on public.posts to authenticated;
