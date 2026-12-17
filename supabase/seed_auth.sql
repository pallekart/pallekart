-- Village Agri Connect - demo login accounts
-- Run ONCE in the Supabase SQL Editor after schema.sql and seed.sql.
-- Password for all demo users: demo1234
-- Phone login uses <phone>@pallekart.local as the login email.
-- In Supabase: Authentication -> Providers -> Email -> turn OFF "Confirm email".
-- Safe to run again: it fixes the password and link if a row already exists.

set search_path = public, extensions;

do $$
declare
  rec record;
  v_id uuid;
  v_email text;
  v_data jsonb;
begin
  for rec in
    select * from (values
      ('u_ramu', '9800000021'),
      ('u_lakshmi', '9900000007'),
      ('u_venkat', '9700000033'),
      ('u_suresh', '9000000055'),
      ('u_admin', '9000000000')
    ) as t(user_id, phone)
  loop
    v_email := rec.phone || '@pallekart.local';
    v_data := jsonb_build_object('sub', '', 'email', v_email, 'email_verified', true);

    select id into v_id from auth.users where email = v_email;
    if v_id is null then
      v_id := gen_random_uuid();
      insert into auth.users (
        instance_id, id, aud, role, email, encrypted_password,
        email_confirmed_at, confirmation_token, recovery_token,
        email_change_token_new, email_change, raw_app_meta_data,
        raw_user_meta_data, created_at, updated_at
      ) values (
        '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
        v_email, crypt('demo1234', gen_salt('bf')),
        now(), '', '', '', '',
        '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
        now(), now()
      );
    else
      update auth.users
      set encrypted_password = crypt('demo1234', gen_salt('bf')),
          email_confirmed_at = coalesce(email_confirmed_at, now()),
          aud = 'authenticated',
          role = 'authenticated',
          raw_app_meta_data = '{"provider":"email","providers":["email"]}'::jsonb,
          updated_at = now()
      where id = v_id;
    end if;

    v_data := jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true);

    update auth.identities
    set identity_data = v_data,
        last_sign_in_at = coalesce(last_sign_in_at, now()),
        updated_at = now()
    where user_id = v_id and provider = 'email';

    if not found then
      insert into auth.identities (
        provider_id, user_id, identity_data, provider,
        last_sign_in_at, created_at, updated_at
      ) values (
        v_id::text, v_id, v_data, 'email', now(), now(), now()
      );
    end if;

    update public.users set auth_user_id = v_id where id = rec.user_id;
  end loop;
end
$$;
