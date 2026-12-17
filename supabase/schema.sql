-- Village Agri Connect - Supabase schema
-- Run this file ONE TIME in the Supabase SQL Editor.
-- It creates every table the app needs, the price-range rule, and the
-- order functions. Safe to run again: tables use IF NOT EXISTS.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------
-- 1. Villages (name, mandal, district, map coordinates)
-- ---------------------------------------------------------------
create table if not exists public.villages (
  id text primary key,
  name_en text not null,
  name_te text not null,
  mandal text not null default '',
  mandal_te text not null default '',
  district text not null default '',
  lat double precision not null,
  lng double precision not null
);

-- ---------------------------------------------------------------
-- 2. Categories (admin managed)
-- ---------------------------------------------------------------
create table if not exists public.categories (
  id text primary key,
  name_en text not null,
  name_te text not null,
  note_en text not null default '',
  note_te text not null default '',
  img text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- 3. Crops
--    base_price = the app base price. Sellers must stay inside
--    price_min .. price_max. Empty min/max = 60% and 200% of base.
-- ---------------------------------------------------------------
create table if not exists public.crops (
  id text primary key,
  category_id text not null references public.categories(id) on delete restrict,
  name_en text not null,
  name_te text not null,
  aliases text[] not null default '{}',
  units text[] not null,
  base_price numeric(12, 2) not null check (base_price > 0),
  price_unit text not null,
  price_min numeric(12, 2),
  price_max numeric(12, 2),
  created_at timestamptz not null default now(),
  constraint crop_price_band check (
    price_min is null
    or price_max is null
    or (price_min > 0 and price_max > price_min)
  )
);

-- ---------------------------------------------------------------
-- 4. Users
--    Passwords are NOT stored here. Use Supabase Auth.
--    auth_user_id links this row to auth.users.id when login is on.
-- ---------------------------------------------------------------
create table if not exists public.users (
  id text primary key,
  name text not null,
  phone text not null unique check (phone ~ '^[0-9]{10}$'),
  village_id text references public.villages(id),
  roles text[] not null default '{BUYER}',
  active_role text not null default 'BUYER' check (active_role in ('BUYER', 'SELLER', 'ADMIN')),
  phone_verified boolean not null default false,
  seller_status text not null default 'NONE' check (seller_status in ('NONE', 'PENDING', 'VERIFIED', 'REJECTED')),
  rating numeric(3, 1) not null default 0,
  deals int not null default 0,
  auth_user_id uuid unique,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- 5. Listings (seller stock)
-- ---------------------------------------------------------------
create table if not exists public.listings (
  id text primary key default gen_random_uuid()::text,
  seller_id text not null references public.users(id),
  crop_id text not null references public.crops(id),
  qty numeric(12, 2) not null check (qty >= 0),
  reserved_qty numeric(12, 2) not null default 0 check (reserved_qty >= 0),
  unit text not null,
  unit_spec_kg numeric(10, 2) check (unit_spec_kg is null or unit_spec_kg > 0),
  price numeric(12, 2) not null check (price > 0),
  negotiable boolean not null default true,
  photos text[] not null default '{}',
  village_id text not null references public.villages(id),
  landmark text not null default '',
  harvest_date date,
  stock_confirmed_at timestamptz not null default now(),
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'PAUSED', 'SOLD_OUT')),
  delivery_enabled boolean not null default false,
  delivery_max_km numeric(6, 1) not null default 0,
  delivery_fee numeric(12, 2) not null default 0,
  delivery_villages text[] not null default '{}',
  loading text not null default 'INCLUDED' check (loading in ('INCLUDED', 'PAID')),
  created_at timestamptz not null default now(),
  constraint listing_free_qty check (reserved_qty <= qty)
);

-- The seller price must be inside the crop band. This check works even if
-- someone calls the API directly, not only in the app.
create or replace function public.check_listing_price()
returns trigger
language plpgsql
as $$
declare
  c public.crops;
  lo numeric;
  hi numeric;
begin
  select * into c from public.crops where id = new.crop_id;
  if not found then
    raise exception 'Crop % does not exist', new.crop_id;
  end if;
  if new.unit = c.price_unit then
    lo := coalesce(c.price_min, c.base_price * 0.6);
    hi := coalesce(c.price_max, c.base_price * 2);
    if new.price < lo or new.price > hi then
      raise exception 'Price % is outside the allowed range % - % for crop %', new.price, lo, hi, new.crop_id;
    end if;
  end if;
  return new;
end
$$;

drop trigger if exists trg_listing_price on public.listings;
create trigger trg_listing_price
  before insert or update of price, unit on public.listings
  for each row execute function public.check_listing_price();

-- ---------------------------------------------------------------
-- 6. Requests (buyer offer, seller accept or counter-offer)
--    price = the price the buyer asks.
--    asking_price = the seller price at request time.
-- ---------------------------------------------------------------
create table if not exists public.requests (
  id text primary key default gen_random_uuid()::text,
  ref text not null unique,
  buyer_id text not null references public.users(id),
  seller_id text not null references public.users(id),
  listing_id text not null references public.listings(id),
  crop_id text not null references public.crops(id),
  qty numeric(12, 2) not null check (qty > 0),
  unit text not null,
  price numeric(12, 2) not null check (price > 0),
  asking_price numeric(12, 2) not null check (asking_price > 0),
  mode text not null check (mode in ('PICKUP', 'SELLER_DELIVERY')),
  delivery_fee numeric(12, 2) not null default 0,
  village_id text not null references public.villages(id),
  address text not null default '',
  needed_date date,
  note text,
  status text not null default 'REQUESTED' check (
    status in ('REQUESTED', 'COUNTER_OFFERED', 'SELLER_ACCEPTED', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'EXPIRED')
  ),
  offer jsonb,
  reject_reason text,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- 7. Orders. Total is fixed when the order is created.
--    Payment is cash or UPI after delivery.
-- ---------------------------------------------------------------
create table if not exists public.orders (
  id text primary key default gen_random_uuid()::text,
  ref text not null unique,
  request_id text not null unique references public.requests(id),
  buyer_id text not null references public.users(id),
  seller_id text not null references public.users(id),
  listing_id text not null references public.listings(id),
  crop_id text not null references public.crops(id),
  qty numeric(12, 2) not null check (qty > 0),
  unit text not null,
  unit_spec_kg numeric(10, 2),
  price numeric(12, 2) not null check (price > 0),
  mode text not null check (mode in ('PICKUP', 'SELLER_DELIVERY')),
  delivery_fee numeric(12, 2) not null default 0,
  total numeric(12, 2) not null check (total > 0),
  village_id text not null references public.villages(id),
  address text not null default '',
  -- Buyer reads this 6-digit code to the seller on the phone.
  confirm_code text not null check (confirm_code ~ '^[0-9]{6}$'),
  -- Buyer gives this 4-digit code after delivery. The seller closes the order.
  delivery_code text not null check (delivery_code ~ '^[0-9]{4}$'),
  seller_confirmed_at timestamptz,
  phone_unlocked_at timestamptz,
  status text not null default 'AWAITING_SELLER' check (
    status in ('AWAITING_SELLER', 'CONFIRMED', 'HANDOVER_PENDING', 'COMPLETED', 'DISPUTED')
  ),
  actual_qty numeric(12, 2),
  payment_mode text check (payment_mode in ('CASH', 'UPI')),
  payment_status text not null default 'PENDING' check (payment_status in ('PENDING', 'PAID')),
  ticket_id text,
  ticket_note text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists public.order_events (
  id bigint generated always as identity primary key,
  order_id text not null references public.orders(id) on delete cascade,
  status text not null,
  by_role text not null default 'SYSTEM' check (by_role in ('BUYER', 'SELLER', 'ADMIN', 'SYSTEM')),
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id text primary key default gen_random_uuid()::text,
  order_id text not null unique references public.orders(id),
  buyer_id text not null references public.users(id),
  seller_id text not null references public.users(id),
  stars int not null check (stars between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id text primary key default gen_random_uuid()::text,
  user_id text not null references public.users(id) on delete cascade,
  title_en text not null,
  title_te text not null default '',
  body_en text not null default '',
  body_te text not null default '',
  link text not null default '/',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_created
  on public.notifications (user_id, created_at desc);

-- Added later for reader tracking and daily alerts. Safe to run again.
alter table public.notifications add column if not exists kind text not null default 'GENERAL';
alter table public.notifications add column if not exists clicked_at timestamptz;

-- One row per device. An Edge Function reads this to send the FCM message.
create table if not exists public.push_tokens (
  token text primary key,
  user_id text not null references public.users(id) on delete cascade,
  platform text not null default 'web',
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- 8. Helpers and views
-- ---------------------------------------------------------------
create or replace function public.haversine_km(
  lat1 double precision,
  lng1 double precision,
  lat2 double precision,
  lng2 double precision
)
returns double precision
language sql
immutable
as $$
  select 2 * 6371 * asin(sqrt(
    sin(radians(lat2 - lat1) / 2) ^ 2
    + cos(radians(lat1)) * cos(radians(lat2)) * sin(radians(lng2 - lng1) / 2) ^ 2
  ));
$$;

create or replace view public.listing_stock as
select
  l.id,
  l.seller_id,
  l.crop_id,
  l.qty,
  l.reserved_qty,
  (l.qty - l.reserved_qty) as free_qty,
  l.unit,
  l.unit_spec_kg,
  l.price,
  l.negotiable,
  l.photos,
  l.village_id,
  v.name_en as village_name_en,
  v.name_te as village_name_te,
  v.lat,
  v.lng,
  l.landmark,
  l.stock_confirmed_at,
  l.status,
  l.delivery_enabled,
  l.delivery_max_km,
  l.delivery_fee,
  c.name_en as crop_name_en,
  c.name_te as crop_name_te,
  u.name as seller_name,
  u.rating as seller_rating,
  u.deals as seller_deals
from public.listings l
join public.crops c on c.id = l.crop_id
join public.villages v on v.id = l.village_id
join public.users u on u.id = l.seller_id;

-- ---------------------------------------------------------------
-- 9. Order functions
-- ---------------------------------------------------------------

-- Buyer confirms the agreed terms. The order and stock reservation are
-- created together, so two buyers cannot reserve the same stock.
create or replace function public.confirm_request(p_request_id text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.requests;
  l public.listings;
  v_order_id text;
begin
  select * into r from public.requests where id = p_request_id for update;
  if not found then
    raise exception 'Request not found';
  end if;
  if r.status <> 'SELLER_ACCEPTED' then
    raise exception 'Seller has not accepted yet';
  end if;

  select * into l from public.listings where id = r.listing_id for update;
  if (l.qty - l.reserved_qty) < r.qty then
    raise exception 'Stock was taken by another buyer';
  end if;

  v_order_id := gen_random_uuid()::text;

  insert into public.orders (
    id, ref, request_id, buyer_id, seller_id, listing_id, crop_id,
    qty, unit, unit_spec_kg, price, mode, delivery_fee, total,
    village_id, address, confirm_code, delivery_code, status, payment_status
  ) values (
    v_order_id, r.ref, r.id, r.buyer_id, r.seller_id, r.listing_id, r.crop_id,
    r.qty, r.unit, l.unit_spec_kg, r.price, r.mode, r.delivery_fee,
    r.price * r.qty + r.delivery_fee, r.village_id, r.address,
    lpad(((100000 + floor(random() * 900000))::int)::text, 6, '0'),
    lpad(((1000 + floor(random() * 9000))::int)::text, 4, '0'),
    'AWAITING_SELLER', 'PENDING'
  );

  update public.requests set status = 'CONFIRMED' where id = r.id;
  update public.listings set reserved_qty = reserved_qty + r.qty where id = r.listing_id;
  insert into public.order_events (order_id, status, by_role)
  values (v_order_id, 'AWAITING_SELLER', 'SYSTEM');

  return v_order_id;
end
$$;

-- Buyer marks the goods received and paid by cash or UPI.
-- The seller must verify the delivery code first (status HANDOVER_PENDING).
create or replace function public.complete_order(
  p_order_id text,
  p_actual_qty numeric,
  p_payment_mode text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.orders;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found';
  end if;
  if o.status <> 'HANDOVER_PENDING' then
    raise exception 'Delivery code is not verified yet';
  end if;
  if p_actual_qty is null or p_actual_qty <= 0 then
    raise exception 'Enter the quantity you received';
  end if;
  if p_payment_mode not in ('CASH', 'UPI') then
    raise exception 'Payment must be CASH or UPI';
  end if;

  update public.orders
  set status = 'COMPLETED',
      actual_qty = p_actual_qty,
      payment_mode = p_payment_mode,
      payment_status = 'PAID',
      completed_at = now()
  where id = p_order_id;

  update public.listings l
  set qty = greatest(0, l.qty - p_actual_qty),
      reserved_qty = greatest(0, l.reserved_qty - o.qty),
      status = case when l.qty - p_actual_qty <= 0 then 'SOLD_OUT' else l.status end
  where l.id = o.listing_id;

  insert into public.order_events (order_id, status, by_role)
  values (p_order_id, 'COMPLETED', 'BUYER');
end
$$;

-- ---------------------------------------------------------------
-- 10. Small seed: villages
-- ---------------------------------------------------------------
insert into public.villages (id, name_en, name_te, mandal, mandal_te, district, lat, lng)
values
  ('v_rudrapur', 'Rudrapur', 'రుద్రపురం', 'Pedakurapadu', 'పెడకురపాడు', 'Guntur', 16.4755, 80.3562),
  ('v_nandi', 'Nandi', 'నంది', 'Pedakurapadu', 'పెడకురపాడు', 'Guntur', 16.4432, 80.3988),
  ('v_kolluru', 'Kolluru', 'కొల్లూరు', 'Sattenapalli', 'సత్తెనపల్లి', 'Guntur', 16.4010, 80.3120),
  ('v_pedakurapadu', 'Pedakurapadu', 'పెడకురపాడు', 'Pedakurapadu', 'పెడకురపాడు', 'Guntur', 16.4830, 80.3480),
  ('v_mangalagiri', 'Mangalagiri', 'మంగళగిరి', 'Mangalagiri', 'మంగళగిరి', 'Guntur', 16.4300, 80.5550),
  ('v_tenali', 'Tenali', 'తెనాలి', 'Tenali', 'తెనాలి', 'Guntur', 16.2390, 80.6450)
on conflict (id) do nothing;

-- ---------------------------------------------------------------
-- 11. Row level security
--     Catalog is public. Personal rows are visible only to the two
--     sides of the deal. Writes need a logged-in Supabase user.
-- ---------------------------------------------------------------
alter table public.villages enable row level security;
alter table public.categories enable row level security;
alter table public.crops enable row level security;
alter table public.users enable row level security;
alter table public.listings enable row level security;
alter table public.requests enable row level security;
alter table public.orders enable row level security;
alter table public.order_events enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;
alter table public.push_tokens enable row level security;

drop policy if exists "catalog villages" on public.villages;
create policy "catalog villages" on public.villages for select using (true);

drop policy if exists "catalog categories" on public.categories;
create policy "catalog categories" on public.categories for select using (true);

drop policy if exists "catalog crops" on public.crops;
create policy "catalog crops" on public.crops for select using (true);

drop policy if exists "own profile" on public.users;
create policy "own profile" on public.users for select using (auth_user_id = auth.uid());

drop policy if exists "update own profile" on public.users;
create policy "update own profile" on public.users for update
  using (auth_user_id = auth.uid()) with check (auth_user_id = auth.uid());

drop policy if exists "public active listings" on public.listings;
create policy "public active listings" on public.listings for select using (
  status = 'ACTIVE'
  or seller_id in (select id from public.users where auth_user_id = auth.uid())
);

drop policy if exists "seller writes own listings" on public.listings;
create policy "seller writes own listings" on public.listings for insert with check (
  seller_id in (select id from public.users where auth_user_id = auth.uid())
);

drop policy if exists "seller updates own listings" on public.listings;
create policy "seller updates own listings" on public.listings for update using (
  seller_id in (select id from public.users where auth_user_id = auth.uid())
);

drop policy if exists "deal sides read requests" on public.requests;
create policy "deal sides read requests" on public.requests for select using (
  buyer_id in (select id from public.users where auth_user_id = auth.uid())
  or seller_id in (select id from public.users where auth_user_id = auth.uid())
);

drop policy if exists "buyer creates request" on public.requests;
create policy "buyer creates request" on public.requests for insert with check (
  buyer_id in (select id from public.users where auth_user_id = auth.uid())
);

drop policy if exists "deal sides update request" on public.requests;
create policy "deal sides update request" on public.requests for update using (
  buyer_id in (select id from public.users where auth_user_id = auth.uid())
  or seller_id in (select id from public.users where auth_user_id = auth.uid())
);

drop policy if exists "deal sides read orders" on public.orders;
create policy "deal sides read orders" on public.orders for select using (
  buyer_id in (select id from public.users where auth_user_id = auth.uid())
  or seller_id in (select id from public.users where auth_user_id = auth.uid())
);

drop policy if exists "deal sides read events" on public.order_events;
create policy "deal sides read events" on public.order_events for select using (
  exists (
    select 1 from public.orders o
    where o.id = order_events.order_id
      and (
        o.buyer_id in (select id from public.users where auth_user_id = auth.uid())
        or o.seller_id in (select id from public.users where auth_user_id = auth.uid())
      )
  )
);

drop policy if exists "reviews are public" on public.reviews;
create policy "reviews are public" on public.reviews for select using (true);

drop policy if exists "buyer writes review" on public.reviews;
create policy "buyer writes review" on public.reviews for insert with check (
  buyer_id in (select id from public.users where auth_user_id = auth.uid())
);

drop policy if exists "own alerts" on public.notifications;
create policy "own alerts" on public.notifications for select using (
  user_id in (select id from public.users where auth_user_id = auth.uid())
);

drop policy if exists "mark own alert read" on public.notifications;
create policy "mark own alert read" on public.notifications for update using (
  user_id in (select id from public.users where auth_user_id = auth.uid())
);

drop policy if exists "own push tokens" on public.push_tokens;
create policy "own push tokens" on public.push_tokens for all using (
  user_id in (select id from public.users where auth_user_id = auth.uid())
) with check (
  user_id in (select id from public.users where auth_user_id = auth.uid())
);

-- Server code (service role) writes alerts for the other side of a deal.
-- Clients never insert alerts, so no insert policy is given to them.
-- The send-push function reads device tokens with the service role.
grant select on public.push_tokens to service_role;
grant select on public.notifications to service_role;

-- ---------------------------------------------------------------
-- 12. Security hardening
--     Safe to run again. These rules stop a logged-in user from
--     editing another user's deal, reading secret codes, or making
--     their own account an admin.
-- ---------------------------------------------------------------

-- 12.1 Users: a user can create only their own profile. Protected
--      fields (roles, admin, verification) are set by the server only.
drop policy if exists "create own profile" on public.users;
create policy "create own profile" on public.users for insert with check (
  auth_user_id = auth.uid()
);

create or replace function public.guard_user_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() is null or auth.role() = 'service_role' then
    return new;
  end if;
  if 'ADMIN' = any(new.roles) or new.active_role = 'ADMIN' then
    raise exception 'Admin accounts are created by the server only';
  end if;
  new.roles := array(select r from unnest(new.roles) r where r in ('BUYER', 'SELLER'));
  if array_length(new.roles, 1) is null then
    new.roles := array['BUYER'];
  end if;
  new.phone_verified := false;
  new.seller_status := case when 'SELLER' = any(new.roles) then 'PENDING' else 'NONE' end;
  new.active_role := case when new.active_role = 'SELLER' then 'SELLER' else 'BUYER' end;
  new.rating := 0;
  new.deals := 0;
  return new;
end
$$;

drop trigger if exists trg_guard_user_insert on public.users;
create trigger trg_guard_user_insert
  before insert on public.users
  for each row execute function public.guard_user_insert();

revoke update on public.users from anon, authenticated;
grant update (name, village_id) on public.users to authenticated;

-- 12.2 Requests: buyer and seller can change only their own fields.
create or replace function public.guard_request_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  is_buyer boolean;
  is_seller boolean;
begin
  if auth.role() is null or auth.role() = 'service_role' then
    return new;
  end if;

  select exists(
    select 1 from public.users where id = old.buyer_id and auth_user_id = auth.uid()
  ) into is_buyer;
  select exists(
    select 1 from public.users where id = old.seller_id and auth_user_id = auth.uid()
  ) into is_seller;

  if new.id <> old.id or new.ref <> old.ref or new.buyer_id <> old.buyer_id
     or new.seller_id <> old.seller_id or new.listing_id <> old.listing_id
     or new.crop_id <> old.crop_id or new.asking_price <> old.asking_price then
    raise exception 'Request identity fields cannot change';
  end if;

  if old.status in ('CONFIRMED', 'REJECTED', 'CANCELLED', 'EXPIRED') then
    raise exception 'This request is closed';
  end if;

  if is_buyer then
    if new.status not in (old.status, 'CANCELLED', 'SELLER_ACCEPTED', 'CONFIRMED') then
      raise exception 'Buyer cannot set this status';
    end if;
    if new.status = 'CONFIRMED' and not (
      old.status = 'SELLER_ACCEPTED'
      and exists (
        select 1 from public.orders
        where request_id = old.id and buyer_id = old.buyer_id
      )
    ) then
      raise exception 'Buyer cannot set this status';
    end if;
    if new.status = 'SELLER_ACCEPTED' and old.status <> 'COUNTER_OFFERED' then
      raise exception 'Nothing to accept';
    end if;
    if (new.price <> old.price or new.qty <> old.qty
        or new.delivery_fee <> old.delivery_fee or new.mode <> old.mode)
       and not (old.status = 'COUNTER_OFFERED' and new.status = 'SELLER_ACCEPTED') then
      raise exception 'Buyer cannot change the terms directly';
    end if;
  elsif is_seller then
    if new.price <> old.price or new.qty <> old.qty or new.delivery_fee <> old.delivery_fee
       or new.mode <> old.mode or new.address <> old.address
       or new.village_id <> old.village_id or new.needed_date is distinct from old.needed_date
       or new.note is distinct from old.note then
      raise exception 'Seller can change only the offer, status and reject reason';
    end if;
    if new.status not in (old.status, 'SELLER_ACCEPTED', 'COUNTER_OFFERED', 'REJECTED') then
      raise exception 'Seller cannot set this status';
    end if;
  else
    raise exception 'Only the buyer or seller can change this request';
  end if;

  return new;
end
$$;

drop trigger if exists trg_guard_request_update on public.requests;
create trigger trg_guard_request_update
  before update on public.requests
  for each row execute function public.guard_request_update();

-- 12.3 Listings: a seller must be verified to publish. Reserved stock
--      and owner cannot be changed from the client.
drop policy if exists "seller writes own listings" on public.listings;
create policy "seller writes own listings" on public.listings for insert with check (
  reserved_qty = 0
  and seller_id in (
    select id from public.users
    where auth_user_id = auth.uid() and seller_status = 'VERIFIED'
  )
);

revoke update on public.listings from anon, authenticated;
grant update (
  qty, unit, unit_spec_kg, price, negotiable, photos, village_id, landmark,
  harvest_date, stock_confirmed_at, status, delivery_enabled, delivery_max_km,
  delivery_fee, delivery_villages, loading
) on public.listings to authenticated;

-- 12.4 Orders: the buyer sees the secret codes, not the seller.
--      The seller actions run through safe functions below.
revoke select on public.orders from anon, authenticated;
grant select (
  id, ref, request_id, buyer_id, seller_id, listing_id, crop_id, qty, unit,
  unit_spec_kg, price, mode, delivery_fee, total, village_id, address,
  seller_confirmed_at, phone_unlocked_at, status, actual_qty, payment_mode,
  payment_status, ticket_id, ticket_note, created_at, completed_at
) on public.orders to authenticated;

create or replace function public.get_order_codes(p_order_id text)
returns table (confirm_code text, delivery_code text)
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.orders;
begin
  select * into o from public.orders where id = p_order_id;
  if not found then
    raise exception 'Order not found';
  end if;
  if not exists (
    select 1 from public.users where id = o.buyer_id and auth_user_id = auth.uid()
  ) then
    raise exception 'Only the buyer can see the order codes';
  end if;
  return query select o.confirm_code, o.delivery_code;
end
$$;

create or replace function public.unlock_order_contact(p_order_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.orders;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found';
  end if;
  if auth.role() is not null and auth.role() <> 'service_role' and not exists (
    select 1 from public.users where id = o.seller_id and auth_user_id = auth.uid()
  ) then
    raise exception 'Only the seller can unlock contact';
  end if;
  if o.status <> 'AWAITING_SELLER' then
    raise exception 'Order is not waiting for the seller';
  end if;
  update public.orders
  set seller_confirmed_at = now(), phone_unlocked_at = now()
  where id = p_order_id;
  insert into public.notifications (user_id, title_en, title_te, body_en, body_te, link)
  values (o.buyer_id, 'Seller confirmed your location', 'విక్రేత మీ లొకేషన్ ఖరారు చేశారు',
    'Order ' || o.ref || ': the seller checked your village and stock. Phone number is unlocked.',
    'ఆర్డర్ ' || o.ref || ': విక్రేత మీ ఊరు, స్టాక్ చూసుకున్నారు. ఫోన్ నంబర్ తెరిచారు.',
    '/b/order/' || o.id);
end
$$;

create or replace function public.confirm_order(p_order_id text, p_code text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.orders;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found';
  end if;
  if auth.role() is not null and auth.role() <> 'service_role' and not exists (
    select 1 from public.users where id = o.seller_id and auth_user_id = auth.uid()
  ) then
    raise exception 'Only the seller can confirm this order';
  end if;
  if o.status <> 'AWAITING_SELLER' then
    raise exception 'Order is not waiting for the seller';
  end if;
  if o.confirm_code <> btrim(coalesce(p_code, '')) then
    raise exception 'Wrong confirmation code';
  end if;
  update public.orders set status = 'CONFIRMED' where id = p_order_id;
  insert into public.order_events (order_id, status, by_role)
  values (p_order_id, 'CONFIRMED', 'SELLER');
end
$$;

create or replace function public.verify_delivery(p_order_id text, p_code text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.orders;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found';
  end if;
  if auth.role() is not null and auth.role() <> 'service_role' and not exists (
    select 1 from public.users where id = o.seller_id and auth_user_id = auth.uid()
  ) then
    raise exception 'Only the seller can verify delivery';
  end if;
  if o.status <> 'CONFIRMED' then
    raise exception 'Order is not confirmed yet';
  end if;
  if o.delivery_code <> btrim(coalesce(p_code, '')) then
    raise exception 'Wrong delivery code';
  end if;
  update public.orders set status = 'HANDOVER_PENDING' where id = p_order_id;
  insert into public.order_events (order_id, status, by_role)
  values (p_order_id, 'HANDOVER_PENDING', 'SELLER');
end
$$;

-- Buyer confirms the agreed terms. Only the buyer of this request can call it.
create or replace function public.confirm_request(p_request_id text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.requests;
  l public.listings;
  v_order_id text;
begin
  select * into r from public.requests where id = p_request_id for update;
  if not found then
    raise exception 'Request not found';
  end if;
  if auth.role() is not null and auth.role() <> 'service_role' and not exists (
    select 1 from public.users where id = r.buyer_id and auth_user_id = auth.uid()
  ) then
    raise exception 'Only the buyer can confirm this request';
  end if;
  if r.status <> 'SELLER_ACCEPTED' then
    raise exception 'Seller has not accepted yet';
  end if;

  select * into l from public.listings where id = r.listing_id for update;
  if (l.qty - l.reserved_qty) < r.qty then
    raise exception 'Stock was taken by another buyer';
  end if;

  v_order_id := gen_random_uuid()::text;

  insert into public.orders (
    id, ref, request_id, buyer_id, seller_id, listing_id, crop_id,
    qty, unit, unit_spec_kg, price, mode, delivery_fee, total,
    village_id, address, confirm_code, delivery_code, status, payment_status
  ) values (
    v_order_id, r.ref, r.id, r.buyer_id, r.seller_id, r.listing_id, r.crop_id,
    r.qty, r.unit, l.unit_spec_kg, r.price, r.mode, r.delivery_fee,
    r.price * r.qty + r.delivery_fee, r.village_id, r.address,
    lpad(((100000 + floor(random() * 900000))::int)::text, 6, '0'),
    lpad(((1000 + floor(random() * 9000))::int)::text, 4, '0'),
    'AWAITING_SELLER', 'PENDING'
  );

  update public.requests set status = 'CONFIRMED' where id = r.id;
  update public.listings set reserved_qty = reserved_qty + r.qty where id = r.listing_id;
  insert into public.order_events (order_id, status, by_role)
  values (v_order_id, 'AWAITING_SELLER', 'SYSTEM');

  return v_order_id;
end
$$;

-- Buyer marks the goods received and paid. Only the buyer of this order can call it.
create or replace function public.complete_order(
  p_order_id text,
  p_actual_qty numeric,
  p_payment_mode text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.orders;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found';
  end if;
  if auth.role() is not null and auth.role() <> 'service_role' and not exists (
    select 1 from public.users where id = o.buyer_id and auth_user_id = auth.uid()
  ) then
    raise exception 'Only the buyer can complete this order';
  end if;
  if o.status <> 'HANDOVER_PENDING' then
    raise exception 'Delivery code is not verified yet';
  end if;
  if p_actual_qty is null or p_actual_qty <= 0 then
    raise exception 'Enter the quantity you received';
  end if;
  if p_payment_mode not in ('CASH', 'UPI') then
    raise exception 'Payment must be CASH or UPI';
  end if;

  update public.orders
  set status = 'COMPLETED',
      actual_qty = p_actual_qty,
      payment_mode = p_payment_mode,
      payment_status = 'PAID',
      completed_at = now()
  where id = p_order_id;

  update public.listings l
  set qty = greatest(0, l.qty - p_actual_qty),
      reserved_qty = greatest(0, l.reserved_qty - o.qty),
      status = case when l.qty - p_actual_qty <= 0 then 'SOLD_OUT' else l.status end
  where l.id = o.listing_id;

  insert into public.order_events (order_id, status, by_role)
  values (p_order_id, 'COMPLETED', 'BUYER');
end
$$;

revoke execute on function public.confirm_request(text) from public, anon;
revoke execute on function public.complete_order(text, numeric, text) from public, anon;
revoke execute on function public.get_order_codes(text) from public, anon;
revoke execute on function public.unlock_order_contact(text) from public, anon;
revoke execute on function public.confirm_order(text, text) from public, anon;
revoke execute on function public.verify_delivery(text, text) from public, anon;
grant execute on function public.confirm_request(text) to authenticated, service_role;
grant execute on function public.complete_order(text, numeric, text) to authenticated, service_role;
grant execute on function public.get_order_codes(text) to authenticated, service_role;
grant execute on function public.unlock_order_contact(text) to authenticated, service_role;
grant execute on function public.confirm_order(text, text) to authenticated, service_role;
grant execute on function public.verify_delivery(text, text) to authenticated, service_role;

-- 12.5 Reviews: only the buyer of a completed order can write one.
drop policy if exists "buyer writes review" on public.reviews;
create policy "buyer writes review" on public.reviews for insert with check (
  buyer_id in (select id from public.users where auth_user_id = auth.uid())
  and exists (
    select 1 from public.orders o
    where o.id = reviews.order_id
      and o.buyer_id = reviews.buyer_id
      and o.status = 'COMPLETED'
  )
);

-- 12.6 Alerts: a user can change only the read time of their own alert.
revoke update on public.notifications from anon, authenticated;
grant update (read_at, clicked_at) on public.notifications to authenticated;

-- ---------------------------------------------------------------
-- 13. App connection: grants, policies, safe functions
-- ---------------------------------------------------------------

grant usage on schema public to anon, authenticated;
grant select on public.villages, public.categories, public.crops to anon, authenticated;
grant select on public.listing_stock to anon, authenticated;
grant select, insert, update, delete on public.push_tokens to authenticated;
grant select on public.notifications to authenticated;
grant select on public.order_events to authenticated;
grant select on public.reviews to anon, authenticated;
grant insert on public.reviews to authenticated;
grant select, insert, update on public.listings to authenticated;
grant select, insert, update on public.requests to authenticated;
grant insert, update, delete on public.categories, public.crops to authenticated;

-- 13.1 Users: profiles are visible to logged-in users, but the phone
--      number column is not readable directly.
drop policy if exists "profiles are visible" on public.users;
create policy "profiles are visible" on public.users for select using (
  auth.role() = 'authenticated'
);

grant select (id, name, village_id, roles, active_role, phone_verified, seller_status,
  rating, deals, auth_user_id, created_at) on public.users to authenticated;
grant insert (id, name, phone, village_id, roles, active_role, auth_user_id)
  on public.users to authenticated;
grant update (name, village_id, active_role) on public.users to authenticated;

-- Guard against a user changing protected profile columns by a direct call.
-- Inside a security definer function current_user is the owner, so RPCs pass.
create or replace function public.guard_user_update()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;
  if new.id <> old.id
     or new.auth_user_id is distinct from old.auth_user_id
     or new.roles <> old.roles
     or new.phone_verified <> old.phone_verified
     or new.seller_status <> old.seller_status
     or new.phone <> old.phone
     or new.rating <> old.rating
     or new.deals <> old.deals then
    raise exception 'Protected profile fields cannot change';
  end if;
  if new.active_role is distinct from old.active_role
     and not (new.active_role = any(old.roles)) then
    raise exception 'You do not have this role';
  end if;
  return new;
end
$$;

drop trigger if exists trg_guard_user_update on public.users;
create trigger trg_guard_user_update
  before update on public.users
  for each row execute function public.guard_user_update();

-- 13.2 Admin check and admin-only catalog writes
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.users
    where auth_user_id = auth.uid() and 'ADMIN' = any(roles)
  );
$$;

grant execute on function public.is_admin() to authenticated;

drop policy if exists "admin reads alerts" on public.notifications;
create policy "admin reads alerts" on public.notifications for select to authenticated
  using (public.is_admin());

drop policy if exists "admin manages categories" on public.categories;
create policy "admin manages categories" on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin manages crops" on public.crops;
create policy "admin manages crops" on public.crops for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "deal sides read orders" on public.orders;
create policy "deal sides read orders" on public.orders for select using (
  buyer_id in (select id from public.users where auth_user_id = auth.uid())
  or seller_id in (select id from public.users where auth_user_id = auth.uid())
  or public.is_admin()
);

-- 13.3 Requests: new requests must start as REQUESTED and be a fair offer
drop policy if exists "buyer creates request" on public.requests;
create policy "buyer creates request" on public.requests for insert with check (
  buyer_id in (select id from public.users where auth_user_id = auth.uid())
  and status = 'REQUESTED'
  and price > 0
  and price <= asking_price
  and price >= asking_price * 0.6
);

-- 13.4 Helper functions for the app
create or replace function public.get_my_contacts()
returns table (user_id text, phone text)
language sql
stable
security definer
set search_path = public
as $$
  with me as (select id from public.users where auth_user_id = auth.uid())
  select u.id, u.phone from public.users u, me where u.id = me.id
  union
  select u.id, u.phone from public.users u
  where exists (
    select 1 from public.orders o, me
    where o.phone_unlocked_at is not null
      and (
        (o.buyer_id = me.id and o.seller_id = u.id)
        or (o.seller_id = me.id and o.buyer_id = u.id)
      )
  );
$$;

create or replace function public.get_my_order_codes()
returns table (order_id text, confirm_code text, delivery_code text)
language sql
stable
security definer
set search_path = public
as $$
  select o.id, o.confirm_code, o.delivery_code
  from public.orders o
  join public.users u on u.id = o.buyer_id
  where u.auth_user_id = auth.uid();
$$;

create or replace function public.set_active_role(p_role text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  u public.users;
begin
  select * into u from public.users where auth_user_id = auth.uid();
  if not found then
    raise exception 'Profile not found';
  end if;
  if not (p_role = any(u.roles)) then
    raise exception 'You do not have this role';
  end if;
  update public.users set active_role = p_role where id = u.id;
end
$$;

create or replace function public.apply_seller()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  u public.users;
begin
  select * into u from public.users where auth_user_id = auth.uid();
  if not found then
    raise exception 'Profile not found';
  end if;
  update public.users
  set roles = case when 'SELLER' = any(u.roles) then u.roles else array_append(u.roles, 'SELLER') end,
      seller_status = case when u.seller_status = 'NONE' then 'PENDING' else u.seller_status end,
      active_role = 'SELLER'
  where id = u.id;
end
$$;

create or replace function public.admin_set_user(
  p_user_id text,
  p_phone_verified boolean,
  p_seller_status text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin only';
  end if;
  if p_seller_status not in ('NONE', 'PENDING', 'VERIFIED', 'REJECTED') then
    raise exception 'Bad seller status';
  end if;
  update public.users
  set phone_verified = coalesce(p_phone_verified, phone_verified),
      seller_status = p_seller_status
  where id = p_user_id;
  if not found then
    raise exception 'User not found';
  end if;
end
$$;

-- 13.5 Buyer actions: dispute and review
create or replace function public.dispute_order(
  p_order_id text,
  p_category text,
  p_note text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.orders;
  v_ticket text;
  v_note text;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found';
  end if;
  if auth.role() is not null and auth.role() <> 'service_role' and not exists (
    select 1 from public.users where id = o.buyer_id and auth_user_id = auth.uid()
  ) then
    raise exception 'Only the buyer can report this order';
  end if;
  if o.status in ('COMPLETED', 'DISPUTED') then
    raise exception 'This order cannot be reported now';
  end if;
  v_ticket := 'TKT-' || floor(10000 + random() * 90000)::int;
  v_note := case
    when btrim(coalesce(p_note, '')) = '' then coalesce(p_category, 'Other')
    else coalesce(p_category, 'Other') || ' - ' || btrim(p_note)
  end;
  update public.orders
  set status = 'DISPUTED', ticket_id = v_ticket, ticket_note = v_note
  where id = p_order_id;
  insert into public.order_events (order_id, status, by_role)
  values (p_order_id, 'DISPUTED', 'BUYER');
end
$$;

create or replace function public.submit_review(
  p_order_id text,
  p_stars int,
  p_comment text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.orders;
  s public.users;
begin
  select * into o from public.orders where id = p_order_id;
  if not found then
    raise exception 'Order not found';
  end if;
  if auth.role() is not null and auth.role() <> 'service_role' and not exists (
    select 1 from public.users where id = o.buyer_id and auth_user_id = auth.uid()
  ) then
    raise exception 'Only the buyer can review this order';
  end if;
  if o.status <> 'COMPLETED' then
    raise exception 'Order is not completed yet';
  end if;
  if p_stars is null or p_stars < 1 or p_stars > 5 then
    raise exception 'Stars must be 1 to 5';
  end if;
  if exists (select 1 from public.reviews where order_id = p_order_id) then
    raise exception 'Review already added';
  end if;
  insert into public.reviews (order_id, buyer_id, seller_id, stars, comment)
  values (p_order_id, o.buyer_id, o.seller_id, p_stars, coalesce(p_comment, ''));
  select * into s from public.users where id = o.seller_id for update;
  update public.users
  set rating = round(
    ((s.rating * greatest(1, s.deals - 1) + p_stars) / greatest(1, s.deals))::numeric,
    1
  )
  where id = o.seller_id;
end
$$;

revoke execute on function public.get_my_contacts() from public, anon;
revoke execute on function public.get_my_order_codes() from public, anon;
revoke execute on function public.set_active_role(text) from public, anon;
revoke execute on function public.apply_seller() from public, anon;
revoke execute on function public.admin_set_user(text, boolean, text) from public, anon;
revoke execute on function public.dispute_order(text, text, text) from public, anon;
revoke execute on function public.submit_review(text, int, text) from public, anon;
grant execute on function public.get_my_contacts() to authenticated, service_role;
grant execute on function public.get_my_order_codes() to authenticated, service_role;
grant execute on function public.set_active_role(text) to authenticated, service_role;
grant execute on function public.apply_seller() to authenticated, service_role;
grant execute on function public.admin_set_user(text, boolean, text) to authenticated, service_role;
grant execute on function public.dispute_order(text, text, text) to authenticated, service_role;
grant execute on function public.submit_review(text, int, text) to authenticated, service_role;

-- 13.6 Server-side alerts. Clients cannot insert alerts directly.
create or replace function public.notify_request_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.notifications (user_id, title_en, title_te, body_en, body_te, link, kind)
    values (new.seller_id, 'New buyer request', 'కొత్త రిక్వెస్ట్',
      'New request ' || new.ref || '. Check the stock and reply.',
      'కొత్త రిక్వెస్ట్ ' || new.ref || '. స్టాక్ చూసి సమాధానం ఇవ్వండి.',
      '/s/request/' || new.id, 'ORDER');
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
    if new.status = 'SELLER_ACCEPTED' and old.status = 'REQUESTED' then
      insert into public.notifications (user_id, title_en, title_te, body_en, body_te, link)
      values (new.buyer_id, 'Seller accepted your price', 'విక్రేత ధర ఒప్పుకున్నారు',
        'Seller accepted request ' || new.ref || '. Confirm to reserve stock.',
        'విక్రేత రిక్వెస్ట్ ' || new.ref || ' ఒప్పుకున్నారు. స్టాక్ రిజర్వ్ కోసం ఖరారు చేయండి.',
        '/b/request/' || new.id);
    elsif new.status = 'COUNTER_OFFERED' then
      insert into public.notifications (user_id, title_en, title_te, body_en, body_te, link)
      values (new.buyer_id, 'Seller sent a counter-offer', 'విక్రేత కౌంటర్ ఆఫర్ పంపారు',
        'Open request ' || new.ref || ' to accept or cancel.',
        'రిక్వెస్ట్ ' || new.ref || ' తెరిచి ఒప్పుకోండి లేదా రద్దు చేయండి.',
        '/b/request/' || new.id);
    elsif new.status = 'REJECTED' then
      insert into public.notifications (user_id, title_en, title_te, body_en, body_te, link)
      values (new.buyer_id, 'Seller cannot supply', 'విక్రేత ఇవ్వలేరు',
        'Request ' || new.ref || ' was rejected. Try another seller.',
        'రిక్వెస్ట్ ' || new.ref || ' తిరస్కరించబడింది. వేరే విక్రేత ప్రయత్నించండి.',
        '/b/request/' || new.id);
    end if;
  end if;
  return new;
end
$$;

drop trigger if exists trg_notify_request on public.requests;
create trigger trg_notify_request
  after insert or update of status on public.requests
  for each row execute function public.notify_request_event();

create or replace function public.notify_order_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.notifications (user_id, title_en, title_te, body_en, body_te, link, kind)
    values (new.seller_id, 'Order to confirm', 'ఖరారు చేయాల్సిన ఆర్డర్',
      'Order ' || new.ref || '. Check the buyer village and stock.',
      'ఆర్డర్ ' || new.ref || '. కొనుగోలుదారు ఊరు, స్టాక్ చూసుకోండి.',
      '/s/order/' || new.id, 'ORDER');
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
    if new.status = 'CONFIRMED' then
      insert into public.notifications (user_id, title_en, title_te, body_en, body_te, link)
      values (new.buyer_id, 'Order confirmed', 'ఆర్డర్ ఖరారైంది',
        'Order ' || new.ref || ' is confirmed. Get the delivery code after handover.',
        'ఆర్డర్ ' || new.ref || ' ఖరారైంది. సరుకు అందిన తర్వాత డెలివరీ కోడ్ ఇవ్వండి.',
        '/b/order/' || new.id);
    elsif new.status = 'HANDOVER_PENDING' then
      insert into public.notifications (user_id, title_en, title_te, body_en, body_te, link)
      values (new.buyer_id, 'Seller marked the delivery', 'విక్రేత డెలివరీ నమోదు చేశారు',
        'Order ' || new.ref || ': check the quantity and record your payment.',
        'ఆర్డర్ ' || new.ref || ': పరిమాణం చూసి చెల్లింపు నమోదు చేయండి.',
        '/b/order/' || new.id);
    elsif new.status = 'COMPLETED' then
      insert into public.notifications (user_id, title_en, title_te, body_en, body_te, link)
      values (new.seller_id, 'Order completed', 'ఆర్డర్ పూర్తయింది',
        'Order ' || new.ref || ': buyer recorded the payment.',
        'ఆర్డర్ ' || new.ref || ': కొనుగోలుదారు చెల్లింపు నమోదు చేశారు.',
        '/s/order/' || new.id);
    elsif new.status = 'DISPUTED' then
      insert into public.notifications (user_id, title_en, title_te, body_en, body_te, link)
      values (new.seller_id, 'Order problem reported', 'ఆర్డర్ సమస్య నమోదు',
        'Order ' || new.ref || ': the buyer reported a problem. Admin will call you.',
        'ఆర్డర్ ' || new.ref || ': కొనుగోలుదారు సమస్య చెప్పారు. అడ్మిన్ కాల్ చేస్తారు.',
        '/s/order/' || new.id);
    end if;
  end if;
  return new;
end
$$;

drop trigger if exists trg_notify_order on public.orders;
create trigger trg_notify_order
  after insert or update of status on public.orders
  for each row execute function public.notify_order_event();

-- Count a completed deal once for the seller rating.
create or replace function public.bump_seller_deals()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'COMPLETED' and old.status is distinct from 'COMPLETED' then
    update public.users set deals = deals + 1 where id = new.seller_id;
  end if;
  return new;
end
$$;

drop trigger if exists trg_bump_seller_deals on public.orders;
create trigger trg_bump_seller_deals
  after update of status on public.orders
  for each row execute function public.bump_seller_deals();

-- ---------------------------------------------------------------
-- 13.7 Daily alerts (8:00 AM IST) and live alert delivery
-- ---------------------------------------------------------------

-- One daily message per user. It is skipped if the user already got today's.
create or replace function public.enqueue_daily_alerts()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  u public.users;
  v_pending int;
  v_count int := 0;
  v_title_en text;
  v_title_te text;
  v_body_en text;
  v_body_te text;
  v_link text;
begin
  for u in select * from public.users where auth_user_id is not null loop
    if u.active_role = 'ADMIN' then
      continue;
    end if;
    if exists (
      select 1 from public.notifications n
      where n.user_id = u.id
        and n.kind = 'DAILY'
        and n.created_at >= (date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata')
    ) then
      continue;
    end if;

    if u.active_role = 'SELLER' then
      select count(*) into v_pending from public.orders
        where seller_id = u.id and status = 'AWAITING_SELLER';
      select v_pending + count(*) into v_pending from public.requests
        where seller_id = u.id and status = 'REQUESTED';
      if v_pending > 0 then
        v_title_en := 'Orders waiting today';
        v_title_te := 'ఈరోజు పెండింగ్ ఆర్డర్లు';
        v_body_en := 'You have ' || v_pending || ' buyer request(s) or order(s) to check. Open the app to reply.';
        v_body_te := 'మీకు ' || v_pending || ' కొనుగోలుదారు రిక్వెస్ట్/ఆర్డర్ ఉన్నాయి. సమాధానం ఇవ్వండి.';
      else
        v_title_en := 'Good morning';
        v_title_te := 'శుభోదయం';
        v_body_en := 'Check your stock and new buyer requests today.';
        v_body_te := 'ఈరోజు మీ స్టాక్, కొత్త రిక్వెస్ట్‌లు చూడండి.';
      end if;
      v_link := '/s';
    else
      select count(*) into v_pending from public.requests
        where buyer_id = u.id and status in ('SELLER_ACCEPTED', 'COUNTER_OFFERED');
      select v_pending + count(*) into v_pending from public.orders
        where buyer_id = u.id and status = 'HANDOVER_PENDING';
      if v_pending > 0 then
        v_title_en := 'Action needed today';
        v_title_te := 'ఈరోజు చూడాల్సినవి';
        v_body_en := 'You have ' || v_pending || ' request(s) or order(s) to confirm today.';
        v_body_te := 'మీకు ' || v_pending || ' రిక్వెస్ట్/ఆర్డర్ ఖరారు చేయాల్సి ఉంది.';
      else
        v_title_en := 'Fresh crops today';
        v_title_te := 'ఈరోజు కొత్త పంటలు';
        v_body_en := 'Check today''s crops and prices in your village.';
        v_body_te := 'మీ ఊరిలో ఈరోజు పంటలు, ధరలు చూడండి.';
      end if;
      v_link := '/b';
    end if;

    insert into public.notifications (user_id, title_en, title_te, body_en, body_te, link, kind)
    values (u.id, v_title_en, v_title_te, v_body_en, v_body_te, v_link, 'DAILY');
    v_count := v_count + 1;
  end loop;
  return v_count;
end
$$;

revoke execute on function public.enqueue_daily_alerts() from public, anon, authenticated;
grant execute on function public.enqueue_daily_alerts() to service_role;

-- Schedule at 02:30 UTC = 08:00 IST. Needs the pg_cron extension (Supabase has it).
do $$
begin
  begin
    execute 'create extension if not exists pg_cron';
  exception when others then
    raise notice 'pg_cron is not available here: %', sqlerrm;
  end;
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'daily-alerts';
    perform cron.schedule('daily-alerts', '30 2 * * *', 'select public.enqueue_daily_alerts()');
  end if;
end
$$;

-- Live alerts in an open tab: Supabase Realtime watches alerts, requests and orders.
alter table public.notifications replica identity full;
alter table public.requests replica identity full;
alter table public.orders replica identity full;
do $$
declare
  t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['notifications', 'requests', 'orders'] loop
      if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = t
      ) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end
$$;

