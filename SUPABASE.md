# Supabase setup

The app runs now on the phone's own storage. The SQL below makes the same data
ready for Supabase. Follow these steps in order.

## 1. Create the project

1. Go to https://supabase.com and sign in.
2. Click **New project**. Pick a name and a strong database password.
3. Wait for the project to finish.

## 2. Run the schema

1. Open **SQL Editor** in the left menu.
2. Click **New query**.
3. Copy all of `supabase/schema.sql` into the editor.
4. Click **Run**. You should see "Success. No rows returned".
5. Open a new query, copy all of `supabase/seed.sql`, and click **Run**.
   This adds the demo villages, categories, crops, users and lots.
6. Open a new query, copy all of `supabase/seed_auth.sql`, and click **Run**.
   This creates the demo login accounts (password `demo1234`).
7. Open **Authentication -> Providers -> Email** and turn **OFF**
   "Confirm email". New users must log in right after signup.
8. Open `supabase/queries.sql` in the SQL Editor and click **Run**
   to test the full order flow.

The schema and seed files are safe to run again.

### Check the setup

Run `supabase/check.sql` in the SQL Editor. After a good setup you see:
`anon_reads_villages = true`, `demo_auth_users = 5`, `linked_users = 5`,
`listings = 26`.

### If SQL Editor shows an error

1. Select all text in the editor (Ctrl+A), then click **Run**.
2. Look below the editor in the **Results** panel. A failed query shows a red
   box: "Failed to run sql query: ERROR: ...". Send that full text.
3. Click the clock icon (**Query history**) to see old runs and their errors.
4. Copy the files again from `supabase/`, in this order: `schema.sql`,
   `seed.sql`, `seed_auth.sql`. Wait for "Success. No rows returned" each time.

Phone login uses `<phone>@pallekart.local` as the Supabase Auth email.
Users only see this internal email, not the app.

## 3. Get the two keys

1. Open **Project Settings -> API**.
2. Copy **Project URL**.
3. Copy the **anon public** key.

## 4. Set the keys on this computer

Create a file named `.env` in the project folder (copy `.env.example`):

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Keep the `service_role` key off the web app. It can delete all data.

## 5. Tables and app fields

| App | Table | Notes |
| --- | --- | --- |
| `Village` | `villages` | name, mandal, lat, lng |
| `Category` | `categories` | admin managed |
| `Crop` | `crops` | `priceHint` -> `base_price`, `priceUnit` -> `price_unit`, `priceMin`/`priceMax` -> band |
| `User` | `users` | password is not stored; use Supabase Auth |
| `Listing` | `listings` | `qty - reserved_qty` is free stock |
| `PurchaseRequest` | `requests` | `price` is the buyer offer, `asking_price` is the seller price |
| `Order` | `orders` | `total` is fixed; `payment_mode` is CASH or UPI |
| `OrderEvent` | `order_events` | full status history |
| `Review` | `reviews` | stars and comment |
| `AppNotification` | `notifications` | in-app alerts, one row per user |
| FCM device token | `push_tokens` | one row per phone, server sends the push |

## 6. Price rule

The app sets `base_price`. The seller must set a price between `price_min` and
`price_max`. If both are empty, the database uses 60% and 200% of the base.
A trigger (`trg_listing_price`) rejects any other price, even from a direct API
call. The admin can change the band for each crop for the season.

## 7. Order and payment rule

`confirm_request()` creates the order, checks free stock, reserves it, and
fixes the total in one transaction. `complete_order()` marks the order
completed, stores the actual quantity received, and stores the payment as
`CASH` or `UPI` with `payment_status = 'PAID'`.

## 8. Login

Row level security uses `auth.uid()` through `users.auth_user_id`. Until the app
uses Supabase Auth, the anon key can read the catalog but cannot write user,
listing or order rows. The next step is to connect Supabase Auth (phone OTP) and
set `users.auth_user_id` for each user.
