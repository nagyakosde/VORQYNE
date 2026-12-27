-- Audit follow-up előkészítés (2026-12-27). Éles aktiválás csak Ákos
-- külön jóváhagyásával. Secretet nem tartalmaz.
alter table public.profiles add column if not exists is_private boolean default false;
alter table public.age_assurance add column if not exists age_band text;
alter table public.age_assurance add column if not exists updated_at timestamptz default now();
alter table public.age_assurance add column if not exists kai_session_id text;
alter table public.age_assurance add column if not exists kai_challenge_id text;
alter table public.moderation_email_outbox add column if not exists attempts integer not null default 0;
alter table public.moderation_email_outbox add column if not exists next_retry_at timestamptz;
alter table public.moderation_email_outbox add column if not exists last_error text;
create index if not exists moderation_email_outbox_retry_idx
  on public.moderation_email_outbox(status, next_retry_at, created_at);
