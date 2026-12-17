-- Village Agri Connect - ready-to-run queries
-- Run supabase/seed.sql ONCE first, then run this file in the Supabase
-- SQL Editor. Safe to run again: demo rows are skipped when they exist.

-- ---------------------------------------------------------------
-- 1. Map search: who has gaddi near Rudrapur, with km and stock
-- ---------------------------------------------------------------
select
  s.id,
  s.crop_name_te,
  s.seller_name,
  s.village_name_te,
  s.free_qty,
  s.unit,
  s.price,
  round(public.haversine_km(me.lat, me.lng, s.lat, s.lng)::numeric, 1) as km
from public.listing_stock s
cross join (select lat, lng from public.villages where id = 'v_rudrapur') me
where s.crop_id = 'gaddi'
  and s.status = 'ACTIVE'
  and s.free_qty > 0
  and public.haversine_km(me.lat, me.lng, s.lat, s.lng) <= 10
order by km;

-- ---------------------------------------------------------------
-- 2. Only the villages that have gaddi (map dots)
-- ---------------------------------------------------------------
select
  v.id,
  v.name_en,
  v.name_te,
  v.lat,
  v.lng,
  count(s.id) as lots,
  coalesce(sum(s.free_qty), 0) as total_free
from public.villages v
left join public.listing_stock s
  on s.village_id = v.id
 and s.crop_id = 'gaddi'
 and s.status = 'ACTIVE'
 and s.free_qty > 0
group by v.id, v.name_en, v.name_te, v.lat, v.lng
having count(s.id) > 0
order by total_free desc;

-- ---------------------------------------------------------------
-- 3. Admin adds tomato with a seller price range 250 to 700
-- ---------------------------------------------------------------
insert into public.crops
  (id, category_id, name_en, name_te, aliases, units, base_price, price_unit, price_min, price_max)
values
  ('tomato', 'vegetables', 'Tomato', 'టమాటా', '{tomato}', '{kg,crate,bag}', 350, 'crate', 250, 700)
on conflict (id) do update set
  base_price = excluded.base_price,
  price_min = excluded.price_min,
  price_max = excluded.price_max;

-- ---------------------------------------------------------------
-- 4. Seller adds tomato stock (price 380 is inside the band)
-- ---------------------------------------------------------------
insert into public.listings
  (id, seller_id, crop_id, qty, unit, unit_spec_kg, price, negotiable,
   photos, village_id, landmark, harvest_date, delivery_enabled,
   delivery_max_km, delivery_fee, loading)
values
  ('l_demo_tomato', 'u_lakshmi', 'tomato', 30, 'crate', 20, 380, true,
   '{/crops/vegetables.jpg}', 'v_nandi', 'Near the water tank', current_date - 1, true,
   9, 0, 'INCLUDED')
on conflict (id) do nothing;

-- ---------------------------------------------------------------
-- 5. Buyer sends a request with a lower price offer
--    asking 380, buyer offers 340 per crate.
-- ---------------------------------------------------------------
insert into public.requests
  (ref, buyer_id, seller_id, listing_id, crop_id, qty, unit, price,
   asking_price, mode, delivery_fee, village_id, address, needed_date,
   status, expires_at)
values
  ('VAC-26-000001', 'u_suresh', 'u_lakshmi', 'l_demo_tomato', 'tomato',
   4, 'crate', 340, 380, 'SELLER_DELIVERY', 0, 'v_rudrapur',
   'Rudrapur main road', current_date, 'REQUESTED', now() + interval '4 hours')
on conflict (ref) do nothing
returning id, ref, price, status;

-- ---------------------------------------------------------------
-- 6. Seller accepts the buyer price
-- ---------------------------------------------------------------
update public.requests
set status = 'SELLER_ACCEPTED'
where ref = 'VAC-26-000001'
  and status = 'REQUESTED'
returning id, ref, price, status;

-- ---------------------------------------------------------------
-- 7. Buyer confirms. Order is created and stock is reserved.
--    Runs only when the request is accepted and has no order yet.
-- ---------------------------------------------------------------
do $$
declare
  v_request_id text;
  v_order_id text;
begin
  select r.id into v_request_id
  from public.requests r
  where r.ref = 'VAC-26-000001'
    and r.status = 'SELLER_ACCEPTED'
    and not exists (select 1 from public.orders o where o.request_id = r.id);

  if v_request_id is not null then
    v_order_id := public.confirm_request(v_request_id);
    raise notice 'Order created: %', v_order_id;
  else
    raise notice 'No accepted request waiting. Order already exists or seller has not accepted.';
  end if;
end
$$;

-- ---------------------------------------------------------------
-- 8. Seller marks handover done (uses the buyer codes, like the app)
-- ---------------------------------------------------------------
do $$
declare
  o public.orders;
begin
  select * into o from public.orders where ref = 'VAC-26-000001';
  if not found then
    raise notice 'Order not found. Run query 7 first.';
    return;
  end if;

  if o.status = 'AWAITING_SELLER' then
    perform public.unlock_order_contact(o.id);
    perform public.confirm_order(o.id, o.confirm_code);
    select * into o from public.orders where id = o.id;
  end if;

  if o.status = 'CONFIRMED' then
    perform public.verify_delivery(o.id, o.delivery_code);
    raise notice 'Seller marked handover done for %', o.ref;
  else
    raise notice 'Handover already done or order is %', o.status;
  end if;
end
$$;

-- ---------------------------------------------------------------
-- 9. Buyer receives goods and pays by cash or UPI
-- ---------------------------------------------------------------
do $$
declare
  o public.orders;
begin
  select * into o from public.orders where ref = 'VAC-26-000001';
  if not found then
    raise notice 'Order not found. Run query 7 first.';
    return;
  end if;

  if o.status = 'HANDOVER_PENDING' then
    perform public.complete_order(o.id, o.qty, 'UPI');
    raise notice 'Order % completed', o.ref;
  else
    raise notice 'Order is %, nothing to complete', o.status;
  end if;
end
$$;

-- ---------------------------------------------------------------
-- 10. Orders with final amount and payment state
-- ---------------------------------------------------------------
select
  o.ref,
  c.name_te as crop,
  o.qty,
  o.unit,
  o.price as agreed_price,
  o.total,
  o.payment_mode,
  o.payment_status,
  o.status,
  o.created_at
from public.orders o
join public.crops c on c.id = o.crop_id
order by o.created_at desc;

-- ---------------------------------------------------------------
-- 11. Seller dashboard: free stock in each lot
-- ---------------------------------------------------------------
select id, crop_id, qty, reserved_qty, (qty - reserved_qty) as free_qty, unit, price, status
from public.listings
where seller_id = 'u_ramu'
order by created_at desc;

-- ---------------------------------------------------------------
-- 12. Order code check (seller confirms with the buyer's code)
-- ---------------------------------------------------------------
select ref, confirm_code, delivery_code, status, phone_unlocked_at
from public.orders
where ref = 'VAC-26-000001';

-- ---------------------------------------------------------------
-- 13. Alerts for one user
-- ---------------------------------------------------------------
select title_en, title_te, body_en, link, created_at
from public.notifications
where user_id = 'u_ramu'
order by created_at desc
limit 20;

-- ---------------------------------------------------------------
-- 14. Push tokens
-- The app saves the real FCM token in public.push_tokens when a user
-- taps Allow alerts. Do not insert a fake token here.
