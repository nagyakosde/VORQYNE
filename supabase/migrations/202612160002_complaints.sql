create table if not exists public.complaints (
 id uuid primary key default gen_random_uuid(),
 reporter_id uuid, reported_user_id uuid, content_type text, content_id text,
 category text, details text, link text, created_at timestamptz not null default now()
);
alter table public.complaints enable row level security;
drop policy if exists "insert complaints" on public.complaints;
create policy "insert complaints" on public.complaints for insert with check (auth.uid()=reporter_id);
drop policy if exists "owner read complaints" on public.complaints;
create policy "owner read complaints" on public.complaints for select using (exists(select 1 from public.profiles where id=auth.uid() and role='owner'));
