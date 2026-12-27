-- Audit follow-up előkészítés (2026-12-27). Éles aktiválás csak Ákos
-- külön jóváhagyásával. Secretet nem tartalmaz.
--
-- ŐSZINTE ÁLLAPOT (ez a migráció semmit nem aktivál önmagában):
-- * Kai by k-ID: nincs beállítva Kai secret/API-kulcs, ezért valódi
--   korellenőrzés továbbra sincs; az alábbi kai_* oszlopok csak helyet
--   készítenek elő, kitölteni csak szerveroldali (service-role) folyamat
--   tudja majd, kliensből nem.
-- * Moderációs e-mail: nincs beállítva e-mail-szolgáltató secret, ezért
--   a moderation_email_outbox sorai 'pending' állapotban maradnak, levél
--   nem megy ki. Az attempts/next_retry_at/last_error csak a későbbi
--   küldő Edge Function újrapróbálkozását készíti elő.
-- * Prémium előfizetés és Printful árszinkron: csak tábla/RLS
--   előkészítés. Fizetés, Stripe/Printful secret és éles eladás nincs;
--   írás kizárólag service-role (webhook/Edge Function) úton történhet,
--   Gewerbe + ELSTER és Ákos jóváhagyása után.
alter table public.profiles add column if not exists is_private boolean not null default false;
alter table public.age_assurance add column if not exists age_band text;
alter table public.age_assurance add column if not exists updated_at timestamptz default now();
alter table public.age_assurance add column if not exists kai_session_id text;
alter table public.age_assurance add column if not exists kai_challenge_id text;
alter table public.moderation_email_outbox add column if not exists attempts integer not null default 0;
alter table public.moderation_email_outbox add column if not exists next_retry_at timestamptz;
alter table public.moderation_email_outbox add column if not exists last_error text;
create index if not exists moderation_email_outbox_retry_idx
  on public.moderation_email_outbox(status, next_retry_at, created_at);

-- =====================================================================
-- 1) Push tokenek
-- A kliens (lib/pushNotifications.ts) már ezt várja:
--   supabase.from('push_tokens').upsert(
--     { user_id, token, platform }, { onConflict: 'token' })
-- ezért a token egyedi. A token küldésre alkalmas azonosító, ezért
-- más felhasználóét senki nem olvashatja; írás csak saját sorra.
-- Ismert korlát: ha ugyanazon a készüléken másik fiók lép be, az
-- upsert a régi tulajdonos sora miatt RLS-hibát ad, amíg a régi sor
-- törlődik (kijelentkezéskor a kliensnek törölnie kell a saját tokenét).
-- =====================================================================
create table if not exists public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  token text not null unique check (char_length(token) between 1 and 512),
  platform text not null check (platform in ('ios', 'android', 'web')),
  last_seen_at timestamptz not null default now(),
  disabled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists push_tokens_user_idx
  on public.push_tokens(user_id) where disabled_at is null;

-- Újraregisztráláskor (kliens upsert) a token újra aktív és friss:
-- a kliens disabled_at-et nem küld, ezért változatlan disabled_at
-- mellett töröljük. A szerver letiltása null -> időpont változás,
-- azt ez nem írja felül.
create or replace function public.touch_push_token()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  if new.disabled_at is not distinct from old.disabled_at then
    new.disabled_at = null;
    new.last_seen_at = now();
  end if;
  return new;
end;
$$;
revoke all on function public.touch_push_token() from public, anon, authenticated;
drop trigger if exists push_tokens_touch_updated_at on public.push_tokens;
create trigger push_tokens_touch_updated_at
  before update on public.push_tokens
  for each row execute function public.touch_push_token();

alter table public.push_tokens enable row level security;
drop policy if exists "Read own push tokens" on public.push_tokens;
create policy "Read own push tokens" on public.push_tokens
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Register own push token" on public.push_tokens;
create policy "Register own push token" on public.push_tokens
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Update own push token" on public.push_tokens;
create policy "Update own push token" on public.push_tokens
  for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Delete own push token" on public.push_tokens;
create policy "Delete own push token" on public.push_tokens
  for delete to authenticated using (auth.uid() = user_id);
revoke all on public.push_tokens from anon;
grant select, insert, update, delete on public.push_tokens to authenticated;
-- Küldéshez a szerver (service-role Edge Function) olvassa a tokeneket;
-- kliensből másnak push nem küldhető, és Expo push secret sincs itt.

-- =====================================================================
-- 2) Követéskérések privát profilhoz
-- A kliens (follow-requests.tsx) már ezt várja:
--   from('follow_requests').select('id,requester_id,status,created_at')
--     .eq('target_id', uid).eq('status', 'pending')
--   rpc('accept_follow_request' | 'decline_follow_request',
--       { p_request_id })
-- A meglévő follows tábla (follower_id, following_id) változatlan:
-- elfogadáskor oda kerül be a sor.
-- =====================================================================
create table if not exists public.follow_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  target_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint follow_requests_no_self check (requester_id <> target_id)
);
-- Egy függő kérés lehet ugyanattól ugyanannak.
create unique index if not exists follow_requests_one_pending_idx
  on public.follow_requests(requester_id, target_id)
  where status = 'pending';
create index if not exists follow_requests_target_idx
  on public.follow_requests(target_id, status, created_at desc);
create index if not exists follow_requests_requester_idx
  on public.follow_requests(requester_id, status, created_at desc);

drop trigger if exists follow_requests_touch_updated_at on public.follow_requests;
create trigger follow_requests_touch_updated_at
  before update on public.follow_requests
  for each row execute function public.touch_updated_at();

-- Segéd az insert policyhoz: ugyanarra a táblára hivatkozó al-lekérdezés
-- RLS policyban rekurziót okozhat, ezért SECURITY DEFINER függvény.
-- Csak a saját elutasítását kérdezheti le vele a bejelentkezett felhasználó.
create or replace function public.follow_request_recently_declined(
  p_requester_id uuid, p_target_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() = p_requester_id and exists (
    select 1 from public.follow_requests
    where requester_id = p_requester_id
      and target_id = p_target_id
      and status = 'declined'
      and responded_at > now() - interval '7 days'
  );
$$;
revoke all on function public.follow_request_recently_declined(uuid, uuid) from public, anon;
grant execute on function public.follow_request_recently_declined(uuid, uuid) to authenticated;

alter table public.follow_requests enable row level security;
drop policy if exists "Follow requests visible to both sides" on public.follow_requests;
create policy "Follow requests visible to both sides" on public.follow_requests
  for select to authenticated
  using (auth.uid() = requester_id or auth.uid() = target_id);
-- Közvetlen beszúrás is csak szabályosan: saját kérés, privát célprofil,
-- még nem követi, egyik fél sincs tiltva, és elutasítás után 7 napig
-- nem kérhető újra (értesítés-spam ellen). A javasolt út a
-- request_follow() RPC, ami ugyanezt érthető hibával ellenőrzi.
drop policy if exists "Request follow as self" on public.follow_requests;
create policy "Request follow as self" on public.follow_requests
  for insert to authenticated
  with check (
    auth.uid() = requester_id
    and status = 'pending'
    and exists (
      select 1 from public.profiles p
      where p.id = target_id and coalesce(p.is_private, false) = true
        and (p.banned_until is null or p.banned_until <= now())
    )
    and exists (
      select 1 from public.profiles p
      where p.id = requester_id
        and (p.banned_until is null or p.banned_until <= now())
    )
    and not exists (
      select 1 from public.follows f
      where f.follower_id = requester_id and f.following_id = target_id
    )
    and not public.follow_request_recently_declined(requester_id, target_id)
  );
-- Saját függő kérés visszavonása törléssel; státuszt közvetlenül
-- senki nem írhat át, az csak az accept/decline RPC-n megy.
drop policy if exists "Cancel own pending follow request" on public.follow_requests;
create policy "Cancel own pending follow request" on public.follow_requests
  for delete to authenticated
  using (auth.uid() = requester_id and status = 'pending');
revoke all on public.follow_requests from anon;
revoke update on public.follow_requests from authenticated;
grant select, insert, delete on public.follow_requests to authenticated;

-- Értesítés új követéskérésről (a notifications tábla meglévő
-- 'follow' típusával; új típushoz constraint-módosítás kellene).
create or replace function public.notify_follow_request()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notifications(recipient_id, actor_id, notification_type, entity_id, message)
  values (new.target_id, new.requester_id, 'follow', new.id, 'Követéskérést kaptál');
  return new;
end;
$$;
revoke all on function public.notify_follow_request() from public, anon, authenticated;
drop trigger if exists follow_requests_notify on public.follow_requests;
create trigger follow_requests_notify
  after insert on public.follow_requests
  for each row execute function public.notify_follow_request();

-- Értesítés új követőről. Eddig a 'follow' értesítést semmi nem hozta
-- létre; így közvetlen követésnél és kérés elfogadásánál is egységes.
create or replace function public.notify_new_follower()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notifications(recipient_id, actor_id, notification_type, entity_id, message)
  values (new.following_id, new.follower_id, 'follow', null, 'Új követőd van');
  return new;
end;
$$;
revoke all on function public.notify_new_follower() from public, anon, authenticated;
drop trigger if exists follows_notify on public.follows;
create trigger follows_notify
  after insert on public.follows
  for each row execute function public.notify_new_follower();

-- Egységes belépő a kliensnek: nyilvános profilt azonnal követ,
-- privátnál függő kérést hoz létre (vagy a meglévőt adja vissza).
create or replace function public.request_follow(p_target_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_private boolean;
  v_request uuid;
begin
  if v_user is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_target_id is null or p_target_id = v_user then
    raise exception 'Invalid follow target' using errcode = '22023';
  end if;
  select coalesce(is_private, false) into v_private
    from public.profiles where id = p_target_id;
  if v_private is null then
    raise exception 'Profile not found' using errcode = '23503';
  end if;
  if exists (
    select 1 from public.profiles
    where id in (v_user, p_target_id)
      and banned_until is not null and banned_until > now()
  ) then
    raise exception 'Banned user cannot follow or be followed' using errcode = '42501';
  end if;
  if exists (
    select 1 from public.follows
    where follower_id = v_user and following_id = p_target_id
  ) then
    return jsonb_build_object('status', 'following', 'request_id', null);
  end if;
  if not v_private then
    insert into public.follows(follower_id, following_id)
    values (v_user, p_target_id)
    on conflict (follower_id, following_id) do nothing;
    return jsonb_build_object('status', 'following', 'request_id', null);
  end if;
  select id into v_request from public.follow_requests
   where requester_id = v_user and target_id = p_target_id
     and status = 'pending';
  if v_request is not null then
    return jsonb_build_object('status', 'pending', 'request_id', v_request);
  end if;
  if exists (
    select 1 from public.follow_requests
    where requester_id = v_user and target_id = p_target_id
      and status = 'declined'
      and responded_at > now() - interval '7 days'
  ) then
    raise exception 'Follow request was declined recently' using errcode = '42501';
  end if;
  begin
    insert into public.follow_requests(requester_id, target_id)
    values (v_user, p_target_id)
    returning id into v_request;
  exception when unique_violation then
    -- Párhuzamos kérés már létrehozta a függő sort.
    select id into v_request from public.follow_requests
     where requester_id = v_user and target_id = p_target_id
       and status = 'pending';
  end;
  return jsonb_build_object('status', 'pending', 'request_id', v_request);
end;
$$;
revoke all on function public.request_follow(uuid) from public, anon;
grant execute on function public.request_follow(uuid) to authenticated;

create or replace function public.accept_follow_request(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_requester uuid;
begin
  if v_user is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  select requester_id into v_requester
    from public.follow_requests
   where id = p_request_id and target_id = v_user and status = 'pending'
   for update;
  if v_requester is null then
    raise exception 'Follow request not found or already handled' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.profiles
    where id in (v_user, v_requester)
      and banned_until is not null and banned_until > now()
  ) then
    raise exception 'Banned user cannot follow or be followed' using errcode = '42501';
  end if;
  insert into public.follows(follower_id, following_id)
  values (v_requester, v_user)
  on conflict (follower_id, following_id) do nothing;
  update public.follow_requests
     set status = 'accepted', responded_at = now()
   where id = p_request_id;
  insert into public.notifications(recipient_id, actor_id, notification_type, entity_id, message)
  values (v_requester, v_user, 'follow', p_request_id, 'Elfogadták a követéskérésedet');
  return jsonb_build_object('status', 'accepted', 'requester_id', v_requester);
end;
$$;
revoke all on function public.accept_follow_request(uuid) from public, anon;
grant execute on function public.accept_follow_request(uuid) to authenticated;

-- Elutasítás csendben történik: a kérő nem kap értesítést róla.
create or replace function public.decline_follow_request(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_requester uuid;
begin
  if v_user is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  select requester_id into v_requester
    from public.follow_requests
   where id = p_request_id and target_id = v_user and status = 'pending'
   for update;
  if v_requester is null then
    raise exception 'Follow request not found or already handled' using errcode = '22023';
  end if;
  update public.follow_requests
     set status = 'declined', responded_at = now()
   where id = p_request_id;
  return jsonb_build_object('status', 'declined', 'requester_id', v_requester);
end;
$$;
revoke all on function public.decline_follow_request(uuid) from public, anon;
grant execute on function public.decline_follow_request(uuid) to authenticated;

-- A kérésrendszer csak akkor ér valamit, ha privát profilt nem lehet
-- közvetlen follows-beszúrással megkerülni. Nyilvános profil követése
-- a kliens jelenlegi közvetlen beszúrásával továbbra is működik;
-- privátnál a kliensnek a request_follow() RPC-t kell hívnia.
drop policy if exists "Follow as self" on public.follows;
create policy "Follow as self" on public.follows
  for insert to authenticated
  with check (
    auth.uid() = follower_id
    and exists (
      select 1 from public.profiles p
      where p.id = following_id and coalesce(p.is_private, false) = false
        and (p.banned_until is null or p.banned_until <= now())
    )
    and exists (
      select 1 from public.profiles p
      where p.id = follower_id
        and (p.banned_until is null or p.banned_until <= now())
    )
  );
-- Privát profil követőlistája kívülállónak nem olvasható; a két fél
-- és nyilvános profil kapcsolatai igen. (Követőszám privát profilnál
-- kívülről így 0-nak látszik, amíg a kliens külön nem kezeli.)
drop policy if exists "Follows readable" on public.follows;
create policy "Follows readable" on public.follows
  for select to anon, authenticated
  using (
    auth.uid() = follower_id
    or auth.uid() = following_id
    or exists (
      select 1 from public.profiles p
      where p.id = following_id and coalesce(p.is_private, false) = false
    )
  );

-- =====================================================================
-- 3) Prémium előfizetés előkészítés (fizetés NINCS aktiválva)
-- Sor csak szerveroldalról (service-role webhook) kerülhet be, miután
-- a fizetési szolgáltató, Gewerbe + ELSTER és a 18+ ellenőrzés kész.
-- Kliens a saját előfizetését olvashatja, írni nem tud: így senki nem
-- adhat magának prémiumot. Csomagár/plan_id véglegesítése Ákos döntése,
-- ezért plan_id szabad szöveg, nem kitalált árlista.
-- =====================================================================
create table if not exists public.premium_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_id text not null check (char_length(plan_id) between 1 and 64),
  provider text not null check (provider in ('stripe', 'apple', 'google', 'manual')),
  provider_customer_id text,
  provider_subscription_id text,
  status text not null default 'incomplete'
    check (status in ('incomplete', 'trialing', 'active', 'past_due', 'cancelled', 'expired')),
  currency text not null default 'eur' check (currency = 'eur'),
  price_cents integer check (price_cents is null or price_cents >= 0),
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint premium_subscriptions_period_order
    check (current_period_start is null or current_period_end is null
           or current_period_end >= current_period_start)
);
create unique index if not exists premium_subscriptions_provider_ref_idx
  on public.premium_subscriptions(provider, provider_subscription_id)
  where provider_subscription_id is not null;
-- Egyszerre egy élő (próba/aktív) előfizetés felhasználónként; a
-- webhooknak meglévő sort kell frissítenie, nem újat beszúrnia.
create unique index if not exists premium_subscriptions_one_live_idx
  on public.premium_subscriptions(user_id)
  where status in ('trialing', 'active');
create index if not exists premium_subscriptions_user_idx
  on public.premium_subscriptions(user_id, created_at desc);

drop trigger if exists premium_subscriptions_touch_updated_at on public.premium_subscriptions;
create trigger premium_subscriptions_touch_updated_at
  before update on public.premium_subscriptions
  for each row execute function public.touch_updated_at();

alter table public.premium_subscriptions enable row level security;
drop policy if exists "Read own premium subscription" on public.premium_subscriptions;
create policy "Read own premium subscription" on public.premium_subscriptions
  for select to authenticated using (auth.uid() = user_id);
revoke all on public.premium_subscriptions from anon;
revoke insert, update, delete on public.premium_subscriptions from authenticated;
grant select on public.premium_subscriptions to authenticated;
-- Nincs insert/update/delete policy szándékosan: service-role only.

-- Saját prémium állapot ellenőrzése a kliensnek. Más felhasználó
-- előfizetése így nem kérdezhető le; nyilvános prémium-jelvényhez
-- külön döntés és külön (csak jelvényt mutató) nézet kell majd.
create or replace function public.current_user_has_premium()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.premium_subscriptions
    where user_id = auth.uid()
      and (
        (status in ('trialing', 'active')
         and (current_period_end is null or current_period_end > now()))
        -- Lemondott, de kifizetett időszak végéig jár a hozzáférés.
        or (status = 'cancelled' and current_period_end > now())
      )
  );
$$;
revoke all on function public.current_user_has_premium() from public, anon;
grant execute on function public.current_user_has_premium() to authenticated;

-- =====================================================================
-- 4) Printful árszinkron előkészítés (szinkron NINCS aktiválva)
-- Azonosítók a meglévő shop_order_items mezőihez igazodnak
-- (product_id, variant_id, color_id, printful_sync_variant_id), hogy
-- rendeléskor a szinkronizált gyártási költség és a bolti ár
-- összevethető legyen. Írás csak service-role Edge Functionből,
-- Printful secret beállítása után. A gyártási költség üzleti adat:
-- kliens nem olvashatja, csak az OWNER.
-- =====================================================================
create table if not exists public.printful_price_sync (
  id uuid primary key default gen_random_uuid(),
  product_id text not null,
  variant_id text not null,
  color_id text not null default '',
  printful_sync_product_id bigint,
  printful_sync_variant_id bigint,
  currency text not null default 'eur' check (currency = 'eur'),
  production_cost_cents integer check (production_cost_cents is null or production_cost_cents >= 0),
  shipping_cost_cents integer check (shipping_cost_cents is null or shipping_cost_cents >= 0),
  retail_price_cents integer check (retail_price_cents is null or retail_price_cents >= 0),
  is_available boolean not null default false,
  last_synced_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, variant_id, color_id)
);
create unique index if not exists printful_price_sync_variant_idx
  on public.printful_price_sync(printful_sync_variant_id)
  where printful_sync_variant_id is not null;
create index if not exists printful_price_sync_stale_idx
  on public.printful_price_sync(last_synced_at)
  where is_available = true;

drop trigger if exists printful_price_sync_touch_updated_at on public.printful_price_sync;
create trigger printful_price_sync_touch_updated_at
  before update on public.printful_price_sync
  for each row execute function public.touch_updated_at();

alter table public.printful_price_sync enable row level security;
drop policy if exists "Owner reads printful price sync" on public.printful_price_sync;
create policy "Owner reads printful price sync" on public.printful_price_sync
  for select to authenticated
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'owner'
    )
  );
revoke all on public.printful_price_sync from anon;
revoke insert, update, delete on public.printful_price_sync from authenticated;
grant select on public.printful_price_sync to authenticated;
-- Nincs kliens írási policy szándékosan: service-role only.
-- Ha a bolti árat később az adatbázisból kell mutatni, külön nyilvános
-- nézet kell, ami a gyártási költséget nem tartalmazza.

-- Szinkronfutások naplója, hogy egy elakadt/hibás szinkron látható
-- legyen, és ne csendben maradjon elavult ár a boltban.
create table if not exists public.printful_price_sync_runs (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'running'
    check (status in ('running', 'succeeded', 'failed')),
  items_seen integer not null default 0 check (items_seen >= 0),
  items_updated integer not null default 0 check (items_updated >= 0),
  error text,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  constraint printful_price_sync_runs_finished_order
    check (finished_at is null or finished_at >= started_at)
);
create index if not exists printful_price_sync_runs_started_idx
  on public.printful_price_sync_runs(started_at desc);

alter table public.printful_price_sync_runs enable row level security;
drop policy if exists "Owner reads printful price sync runs" on public.printful_price_sync_runs;
create policy "Owner reads printful price sync runs" on public.printful_price_sync_runs
  for select to authenticated
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'owner'
    )
  );
revoke all on public.printful_price_sync_runs from anon;
revoke insert, update, delete on public.printful_price_sync_runs from authenticated;
grant select on public.printful_price_sync_runs to authenticated;
