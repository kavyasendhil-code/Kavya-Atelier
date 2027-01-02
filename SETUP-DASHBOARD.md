# New dashboard: setup (about 20 minutes, one time)

The dashboard lives at `/dashboard/` on the site (for now `http://localhost:5173/dashboard/index.html`). Until the keys below are filled in it runs in **demo mode** with sample data.

## 1. Database (Supabase, free)
1. Create an account at supabase.com and a new project (any region near India, e.g. Mumbai). Save the database password.
2. **SQL Editor > New query**: paste all of `supabase/schema.sql` and Run. Then do the same with `supabase/site-pictures-2026-12.sql`.
3. **Authentication > Users > Add user**: Kavya's email and a password (tick "Auto confirm"). **Authentication > Providers > Email**: turn **off** "Allow new users to sign up", so only she can log in.
4. **Make her the owner** (new, important): in SQL Editor run `insert into public.owners (user_id) select id from auth.users where email = 'HER-EMAIL';`. Only users listed in `owners` can open the dashboard data, even if someone else ever got an account.
5. **Authentication > Sessions / Multi-factor**: two-step sign-in (TOTP) is not built into the dashboard yet, so turning it on here adds no protection: use a long password that is used nowhere else. **Authentication > Policies**: set the minimum password length to 12.
6. **Authentication > URL Configuration**: add your site address plus `/dashboard/` (for example `https://kavya-atelier.netlify.app/dashboard/`) under Redirect URLs, so the forgot-password email link works.
7. **Project Settings > API**: copy the **Project URL** and the **anon public** key into BOTH `public/dashboard/config.js` and `src/supabase-config.js`.

## 2. Notification keys
1. Run `node scripts/gen-vapid.mjs`. Put the PUBLIC key in `public/dashboard/config.js` (`vapidPublicKey`). Keep the private key to yourself.

## 3. The notifier (sends the pop-ups)
Needs the Supabase CLI (`npm i -g supabase`, then `supabase login` and `supabase link`):
```
supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:kavya@yourmail WEBHOOK_SECRET=any-long-random-text
supabase functions deploy notify --no-verify-jwt
```
Then in Supabase: **Database > Webhooks > Create**: table `enquiries`, event `Insert`, type "Supabase Edge Functions", function `notify`, add header `x-webhook-secret` = the same WEBHOOK_SECRET.

## 4. Turn notifications on, on each device
Open the dashboard > **Settings > Turn on**. iPhone: first Share > Add to Home Screen, and open it from that icon (iOS 16.4 or newer).

## 5. Publish
Push to GitHub as usual. Netlify serves it at `https://<site>/dashboard/`.

### What gets saved
- Website enquiry form (client and vendor) > dashboard + Netlify Forms backup.
- Every tap on a WhatsApp button on the website > a "WhatsApp" enquiry (with the project being viewed). WhatsApp does not tell us the visitor's number or message.
