-- VORQYNE: komment kedvelés (comment_likes) + saját komment szerkesztésének
-- adatbázis-oldali engedélyezése.
-- Ákos kérése (2026-12-31): komment szerkesztés / törlés megerősítéssel /
-- kedvelés / válasz csomag.
--
-- Megjegyzések:
-- - A válaszokhoz a public.comments.parent_id már létezik
--   (202612070001_initial_social_backend), ahhoz nem kell nyúlni.
-- - A saját komment UPDATE policy/grant a 202612180001_comments_frames_wheel
--   előkészített migrációban is szerepel; itt szándékosan, idempotensen
--   megismételjük, hogy ez az egy fájl önmagában is aktiválja a szerkesztést,
--   függetlenül attól, hogy a 202612180001 élesen lefutott-e már.
-- - ELŐKÉSZÍTETT migráció: éles futtatás csak Ákos külön jóváhagyásával.

create table if not exists public.comment_likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  comment_id uuid not null references public.comments(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id, comment_id)
);
create index if not exists comment_likes_comment_idx on public.comment_likes(comment_id);

alter table public.comment_likes enable row level security;

drop policy if exists "Comment likes readable" on public.comment_likes;
create policy "Comment likes readable" on public.comment_likes
  for select to anon,authenticated using(true);
drop policy if exists "Comment like as self" on public.comment_likes;
create policy "Comment like as self" on public.comment_likes
  for insert to authenticated with check(auth.uid()=user_id);
drop policy if exists "Comment unlike as self" on public.comment_likes;
create policy "Comment unlike as self" on public.comment_likes
  for delete to authenticated using(auth.uid()=user_id);

grant select on public.comment_likes to anon,authenticated;
grant insert,delete on public.comment_likes to authenticated;

-- Saját komment szerkesztése: az induló sémában (202612070001) nem volt
-- UPDATE policy és UPDATE grant a public.comments táblán, ezért a
-- kliensoldali „Módosítás" adatbázis-szinten elutasítódott.
drop policy if exists "Update own comment" on public.comments;
create policy "Update own comment" on public.comments
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
grant update(body) on public.comments to authenticated;
