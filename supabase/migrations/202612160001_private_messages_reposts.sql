create table if not exists public.direct_messages (
 id uuid primary key default gen_random_uuid(),
 sender_id uuid not null, recipient_id uuid not null,
 body text not null, post_id uuid, created_at timestamptz not null default now()
);
create table if not exists public.post_reposts (
 post_id uuid not null, user_id uuid not null, created_at timestamptz not null default now(),
 primary key(post_id,user_id)
);
