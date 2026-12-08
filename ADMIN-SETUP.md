# Adding projects (admin panel)

Projects live in `content/projects/*.json` and are edited through the admin page at `/admin` on the live site.

## One-time setup (about 15 minutes)
1. **GitHub:** the repo must belong to, or be shared with, the person who will edit (`Settings → Collaborators`). Update `repo:` in `public/admin/config.yml` if it moves.
2. **Netlify (free):** sign up with GitHub → *Add new site → Import from Git* → pick the repo. Build command `npm run build`, publish directory `dist` (already in `netlify.toml`).
3. **GitHub login for the admin page:** on GitHub create an OAuth App (*Settings → Developer settings → OAuth Apps*), homepage = the site URL, callback = `https://api.netlify.com/auth/done`. In Netlify: *Site configuration → Access & security → OAuth → Install provider → GitHub* and paste the Client ID and Secret.
4. **Domain:** Netlify → *Domain management* → add `kavyaatelier.com`.

## Day to day
Open `https://<site>/admin` → *Login with GitHub* → **Projects → New Project**. Fill in the form, upload photos, press **Publish**. The site rebuilds and updates in about a minute.

- A project with a *cover image* and a *summary* gets its own page; without them it only shows as a card on the home page.
- *Order on home page*: 1 shows first.
- Switch *Show on website* off to hide a project without deleting it.
