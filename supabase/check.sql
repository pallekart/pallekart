-- Run this in the Supabase SQL Editor to check the setup.
-- Expected result after schema.sql + seed.sql + seed_auth.sql:
--   anon_reads_villages = true, demo_auth_users = 5, linked_users = 5,
--   listings = 26, requests_ok = true

select
  has_table_privilege('anon', 'public.villages', 'select') as anon_reads_villages,
  (select count(*) from auth.users where email like '%@pallekart.local') as demo_auth_users,
  (select count(*) from public.users where auth_user_id is not null) as linked_users,
  (select count(*) from public.users) as profile_users,
  (select count(*) from public.listings) as listings,
  (select count(*) from public.crops) as crops,
  (select count(*) from public.villages) as villages;

-- If anon_reads_villages is false, schema.sql did not finish. Run it again.
-- If demo_auth_users is 0, run seed_auth.sql again.
-- If linked_users is 0, run seed.sql, then seed_auth.sql again.
