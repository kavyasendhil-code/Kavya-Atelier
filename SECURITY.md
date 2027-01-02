# Security notes

**What protects what**
- **Visitors** (anon key, which is public by design) can only ADD an enquiry. Database permissions give them INSERT on 15 columns of one table and nothing else: no reading, changing or deleting, and they cannot set the id, time, status or notes.
- **Spam brake** in the database: per visitor 5 enquiries in 10 minutes and 20 an hour, 6 WhatsApp taps in 10 minutes, no identical repeats within 10 minutes, plus a ceiling for the whole site (the numbers are in `enquiries_throttle`). Limits also cap field sizes. If the brake trips, the form still saves to Netlify Forms.
- **Dashboard data** (enquiries, notes, projects, reviews, push subscriptions, uploads) needs a login AND the user being in `public.owners`. Signups are off.
- **Uploads**: images, mp4, webm only (no SVG), 50 MB each, owner only.
- **Notifier** (`supabase/functions/notify`): refuses anything without the secret header (constant-time compare, secret must be 16+ characters), cleans and shortens the text, only links to the dashboard.
- **Browser protection**: `public/_headers` sets a strict Content-Security-Policy (the dashboard allows scripts from its own origin only, no CDN), HSTS, no framing, no MIME sniffing, a tight Referrer and Permissions policy. The dashboard ships its own copy of supabase-js (`public/dashboard/vendor`) instead of loading it from a CDN.
- **Dashboard output**: every enquiry field is escaped before display; links and image URLs are validated.
- **Old /admin** (Decap) has been removed; the dashboard is the only way to manage content.
- **Dependencies**: `npm audit` shows 0 problems (Vite 7).

- **Dashboard sign-in**: forgot-password flow (same answer whether or not the email exists), 12+ character passwords, a slowing lockout after 5 wrong tries (only in the page; the real limit on guessing is Supabase's own), automatic sign-out after 60 minutes unused while open, and 12 hours after signing in, in any case. Two-step sign-in is not built into the dashboard yet, so the password must be strong and used nowhere else.
- **Activity log**: every change in the dashboard is recorded in `audit_log`, which she can read (Settings) but nobody can edit or delete through the app.
- **Privacy**: `/privacy` notice, linked from the footer and the enquiry form; no cookies or trackers.
- **Housekeeping**: plain 404 page, Dependabot weekly updates (`.github/dependabot.yml`), unused packages removed, HSTS 2 years, cross-origin isolation on the site and dashboard.

**Keep doing**
- GitHub account and Netlify account: turn on two-factor sign-in. Never share the Supabase `service_role` key, the database password or the VAPID private key; none of them belong in the repo.
- If a secret is ever pasted somewhere public, rotate it in Supabase (Project Settings > API) and `supabase secrets set` again.
- Run `npm audit` now and then, and re-run `node scripts/vendor-supabase.mjs` after upgrading `@supabase/supabase-js`.

**Known limits**
- WhatsApp taps are unconfirmed by nature and can be faked by anyone who calls the public insert (the spam brake limits it).
