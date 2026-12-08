-- VORQYNE payment receipt ledger.
-- Payment rows are written only by a trusted server/webhook using service role.
create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null,
  provider_reference text,
  amount_minor bigint not null check (amount_minor >= 0),
  currency text not null default 'EUR' check (char_length(currency) = 3),
  status text not null check (status in ('pending','succeeded','failed','refunded','cancelled')),
  description text not null default 'VORQYNE COIN-vásárlás',
  receipt_url text,
  created_at timestamptz not null default now(),
  unique(provider, provider_reference)
);
create index if not exists payment_transactions_user_idx
  on public.payment_transactions(user_id, created_at desc);
alter table public.payment_transactions enable row level security;
drop policy if exists "Read own payment receipts" on public.payment_transactions;
create policy "Read own payment receipts" on public.payment_transactions
  for select to authenticated using (auth.uid() = user_id);
grant select on public.payment_transactions to authenticated;
revoke insert, update, delete on public.payment_transactions from anon, authenticated;
