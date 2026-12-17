-- VORQYNE webshop orders.
-- Prepared only: do not enable commerce until Gewerbe + ELSTER registration,
-- secure Stripe/Printful secrets, exact catalogue sync and test orders are done.
-- Clients can read their own orders. Writes are intentionally service-role only
-- (Supabase Edge Functions), so the app can never create a paid order itself.

create table if not exists public.shop_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  status text not null default 'pending_payment'
    check (status in ('pending_payment', 'paid', 'payment_failed', 'cancelled', 'refunded')),
  fulfillment_status text not null default 'not_started'
    check (fulfillment_status in (
      'not_started',
      'blocked_disabled',
      'printful_pending',
      'printful_created',
      'printful_failed',
      'shipped',
      'delivered'
    )),
  currency text not null default 'eur' check (currency = 'eur'),
  subtotal_cents integer not null check (subtotal_cents >= 0),
  shipping_cents integer check (shipping_cents is null or shipping_cents >= 0),
  total_cents integer check (total_cents is null or total_cents >= 0),
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text unique,
  printful_order_id bigint unique,
  customer_email text,
  shipping_address jsonb,
  last_error text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.shop_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.shop_orders(id) on delete cascade,
  product_id text not null,
  variant_id text not null,
  product_name text not null,
  variant_label text not null,
  color_id text not null default '',
  color_label text not null default '',
  quantity integer not null check (quantity between 1 and 99),
  unit_amount_cents integer not null check (unit_amount_cents >= 0),
  printful_sync_variant_id bigint,
  created_at timestamptz not null default now(),
  unique (order_id, product_id, variant_id, color_id)
);

create index if not exists shop_orders_user_created_idx
  on public.shop_orders (user_id, created_at desc);
create index if not exists shop_orders_status_idx
  on public.shop_orders (status, fulfillment_status);
create index if not exists shop_order_items_order_idx
  on public.shop_order_items (order_id);

create or replace function public.set_shop_order_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists shop_orders_set_updated_at on public.shop_orders;
create trigger shop_orders_set_updated_at
before update on public.shop_orders
for each row execute function public.set_shop_order_updated_at();

alter table public.shop_orders enable row level security;
alter table public.shop_order_items enable row level security;

drop policy if exists "read own or owner shop orders" on public.shop_orders;
create policy "read own or owner shop orders"
on public.shop_orders
for select
to authenticated
using (
  auth.uid() = user_id
  or exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'owner'
  )
);

drop policy if exists "read own or owner shop order items" on public.shop_order_items;
create policy "read own or owner shop order items"
on public.shop_order_items
for select
to authenticated
using (
  exists (
    select 1
    from public.shop_orders
    where shop_orders.id = shop_order_items.order_id
      and (
        shop_orders.user_id = auth.uid()
        or exists (
          select 1
          from public.profiles
          where profiles.id = auth.uid()
            and profiles.role = 'owner'
        )
      )
  )
);

-- No insert/update/delete policies for authenticated users by design.
-- Supabase service role used by Edge Functions bypasses RLS for trusted writes.
