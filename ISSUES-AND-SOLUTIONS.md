# Kavya Atelier: issues found and their solutions

Written 14 Dec 2026. Covers the scalability and performance review ("can it handle 1000 people at once?"), then the other problems found and fixed while building the dashboard, then what is still open.

**Status key:** FIXED (done and tested) · FIXED, NEEDS FINAL TEST · OPEN (needs a decision or action) · WATCH (fine today, keep an eye on it)

---

## 1. Scalability and performance

### How the site is built (why it scales)
- The website (HTML, CSS, JS, pictures) is static files on Netlify's CDN. Any number of visitors can load it at once.
- The only dynamic things a visitor triggers: reading projects/reviews, loading project photos, sending an enquiry, and tapping WhatsApp (logged).
- The dashboard has one user (Kavya), so its load is tiny.

### Issues and solutions

| # | Issue | Why it hurts at scale | Solution | Status |
|---|---|---|---|---|
| S1 | Review artwork (rolls and sheets) was **13 MB** of PNG | A visitor reaching the reviews downloaded several MB; opening a review another ~5 MB. 1000 visitors = several GB of Netlify bandwidth (20 credits per GB). | Converted to WebP (about 1.2 MB total, no visible change). Originals moved to `design-sources/` (not pushed). Built site went from 14 MB to 2.8 MB. | FIXED |
| S2 | Every visitor made the database run 2 queries (projects, reviews) | The free database is a small shared server; thousands of simultaneous live queries is the wrong job for it. | The website now reads ONE small cached JSON file from public storage (`site/content.json`). The dashboard rewrites it a moment after each save. Returning visitors use their browser copy (5 minutes) with no network at all. | FIXED, NEEDS FINAL TEST (see 4) |
| S3 | Spam guard limited **all visitors combined** to 8 forms a minute | The 9th genuine enquiry in a minute would be rejected; most WhatsApp taps would be dropped on a busy day. | Limits are now per visitor: 5 forms per 10 min and 20 per hour from one address; 5 per hour per phone/email; 6 WhatsApp taps per 10 min. Site-wide ceiling is only a flood guard (40 forms/min, 500/hour; WhatsApp 90/min, 1200/hour). Tested live: 6th and 7th rapid enquiries from one connection were refused. Numbers can be tuned in `supabase/schema.sql`. | FIXED |
| S4 | Pictures uploaded in the dashboard were stored at full size (up to 50 MB) | Each visitor would download the full photo; Supabase gives only 5 GB egress per month. | The dashboard shrinks pictures before upload: long edge max 2200 px, WebP (JPEG on Safari) at about 82%. Never makes a file bigger. Usually under 400 KB. | FIXED |
| S5 | Project gallery pictures all loaded at once | A page with 20 pictures downloaded them all even if the visitor never scrolled. | Gallery and "related projects" pictures now load lazily as they scroll into view. | FIXED |
| S6 | No long-term cache rules | Returning visitors re-downloaded files. | `public/_headers`: files in `/assets/*` cached 1 year (immutable); pictures and fonts shipped with the site cached 1 day then refreshed quietly. | FIXED |
| S7 | If the cached content file can't be reached and the browser has no copy, the site would show the **sample** projects | After launch a slow moment could show fake projects to visitors. | Order is: browser copy, then CDN file, then last copy this browser saw, then files shipped with the site. On every Netlify build `scripts/pull-content.mjs` downloads the real published content into those shipped files, so even the last fallback is real (it only runs on Netlify or with `PULL_CONTENT=1`, so it never overwrites your local sample files). | FIXED |
| S8 | Netlify free plan is **300 credits per month, hard limit** | When credits run out ALL sites pause ("Site not available"). Bandwidth is 20 credits per GB, requests 2 credits per 10,000, each production deploy 15 credits. | After S1 to S6, a home page visit is roughly 0.5 MB on first visit (rough estimate, about 10 to 20 credits per 1000 visitors). Keep deploys few (batch changes). Check Netlify, Usage, after launch. If traffic grows, buy a credit pack or move to a paid plan. | WATCH |
| S9 | Supabase free plan: **5 GB egress, 1 GB storage, 500 MB database** per month | Project photos are served from Supabase Storage. A project page with about 20 compressed pictures is roughly 3 to 5 MB, so about 1000 to 1500 full project views a month use the free egress. | Compression (S4) and lazy loading (S5) already cut this. If the site becomes popular: Supabase Pro ($25/month, 250 GB egress) or put a free CDN (for example Cloudflare) in front of the storage. Check Supabase, Usage, monthly. | WATCH |
| S10 | Free Supabase projects **pause after about a week with no activity** | A very quiet site could pause; the dashboard would stop working until un-paused. | The site falls back to shipped files (S7) so visitors are fine. Un-pause is one click in Supabase. Any dashboard use or database traffic counts as activity. If it ever happens often, upgrade or add a weekly keep-alive. | WATCH |
| S11 | Videos can be up to 50 MB and are served from Supabase | A few visitors watching a video would exhaust the free egress. | Prefer YouTube or Vimeo links for videos (the site already embeds them and the security policy allows it). Keep uploaded videos short. | OPEN (guidance for Kavya) |
| S12 | The home page preloads every project card picture to pick its colour | Fine for a few projects; wasteful with many. | Acceptable now because uploads are compressed. If she adds 20+ projects, make the colour pick lazy. | WATCH |
| S13 | Never load-tested at 1000 separate visitors | A single laptop cannot simulate 1000 different addresses; my single-laptop burst test mostly measured my own connection and was discarded. Single requests were fast (40 to 70 ms). | After the site is live: run a modest sustained test (20 to 50 concurrent for 30 to 60 seconds, keep-alive) against the Netlify address and the cached content file, or use a hosted tool from many locations. Do not hammer the free database directly. | OPEN |
| S14 | Notifications are not deployed yet | Not a scale issue, but "no new enquiry alert" means Kavya only sees enquiries when she opens the dashboard. | Finish the VAPID key, deploy the notifier function and the database webhook (steps in `SETUP-DASHBOARD.md`). A daily follow-up reminder push can be added on top. | OPEN |

---

## 2. Launch blockers found during the review

| # | Issue | Solution | Status |
|---|---|---|---|
| L1 | `kavya-atelier.netlify.app` returns **401 (Login Redirect)**; visitors cannot see the site | In Netlify: Site configuration, Access and security (visitor access / password protection), turn off protection so the site is public. Do this only when ready to launch. | OPEN (needs you) |
| L2 | Nothing from this work is pushed or deployed yet | Commit and push (about 15 credits). Keep `.backup/`, `chat-history.md`, `review.md`, `test-reports/`, `design-sources/` out of git (already in `.gitignore`). | OPEN (needs your go-ahead) |
| L3 | Kavya's real password and two-step sign-in | Set her real password in Supabase, Authentication, Users. Turn on two-step sign-in for Supabase, GitHub and Netlify when you meet her. | OPEN |

---

## 3. Other problems found and fixed while building

| Problem | Cause | Fix |
|---|---|---|
| Vendor enquiry form showed "Could not send just now" | The old spam rule compared only email, phone and message, so a vendor form looked like a repeat of a client form sent a minute earlier | The rule also compares type, name, supply and company. A true double-click now shows "Thank you" (the first copy was saved). |
| "D.gallery.push is not a function" when adding pictures | File inputs wrote a fake path into the draft | File input events are ignored by the draft updater |
| Dashboard theme and menu showed old behaviour after changes | Browser cached old files (local dev) | Production headers set `no-cache` for `/dashboard`; locally use Ctrl+Shift+R |
| Dashboard "Page: /enquiry.html" shown raw | Raw path saved | Shown as "Sent from: Enquiry page on the website" |
| Only New, Contacted, Closed statuses | Too limited | New, Contacted, Follow up, Completed, plus a 3-day reminder plan for a month |
| Layout buttons hard to notice | Small "Full / Half" labels, stale help text | Clear labels ("Full width", "Half (pairs up)") and updated text |
| Wrong security headers on some paths, `vite` vulnerabilities, wide-open database permissions | Early drafts | Full security pass: Vite 7 (0 vulnerabilities), strict headers and CSP, row-level security with column-level grants, audit log, login lockout, idle sign-out, signups off (see `SECURITY.md`) |

---

## 4. The one test still to do (2 minutes)

The cached-content step needs Kavya's login, which I do not hold:
1. Open the dashboard on your computer (Ctrl+Shift+R to refresh).
2. Add a small test project and save.
3. A few seconds later open the site in a private window: the project should appear.
4. Tell me; I will confirm the cached file is public. Then delete the test project (the dashboard refreshes the site again).

Note: once the first save publishes the file, the site shows only published projects (the 2 sample projects disappear), which is the intended behaviour after launch.

---

## 5. Other items still open (from earlier work)

- Notifications setup (S14) and `/security-review` (type it yourself).
- Old admin (`/admin`): decide whether to keep or remove its phone dock; plan to remove it after a few weeks of using the new dashboard.
- Website polish list: review sheet "7 REVIEWS" text near the close button on mobile; footer lettering timing.
- Before launch: read `/privacy` once (draft, not legal advice), add real Instagram and LinkedIn handles and real project photos, set up the domain (registrar lock, SPF/DKIM/DMARC), set the GitHub repo back to private after the build.
- Quotation app (Pooja's): plan in `test-reports/4-quotation-app-plan.md`, waiting for her yes.
