// Runs before every production build (npm run build). Downloads what Kavya has published (the same cached file visitors get)
// and stores it as content/projects/*.json + content/reviews.json, so the copy shipped inside the site is her REAL content,
// not the sample projects. If anything fails, or nothing is published yet, it changes nothing and the build carries on.
// It only writes files when PULL_CONTENT=1 or on Netlify, so a local build never overwrites your sample files.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
if (!(process.env.PULL_CONTENT === '1' || process.env.NETLIFY === 'true')) { console.log('[pull-content] skipped (not Netlify; set PULL_CONTENT=1 to run)'); process.exit(0); }
const url = (readFileSync(join(root, 'src/supabase-config.js'), 'utf8').match(/SUPABASE_URL\s*=\s*'([^']+)'/) || [])[1];
if (!url) { console.log('[pull-content] no Supabase URL, skipped'); process.exit(0); }
try {
  const r = await fetch(`${url}/storage/v1/object/public/site/content.json`, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) { console.log('[pull-content] nothing published yet (' + r.status + '), keeping files as they are'); process.exit(0); }
  const d = await r.json();
  if (!Array.isArray(d.projects) || !d.projects.length) { console.log('[pull-content] no published projects, keeping files'); process.exit(0); }
  const dir = join(root, 'content/projects'); mkdirSync(dir, { recursive: true });
  for (const f of readdirSync(dir)) if (f.endsWith('.json')) rmSync(join(dir, f));
  for (const p of d.projects) {
    if (!/^[a-z0-9-]{1,80}$/.test(p.slug)) continue;
    writeFileSync(join(dir, p.slug + '.json'), JSON.stringify({ ...(p.data || {}), title: p.title, published: p.published, order: p.sort_order, real: true }, null, 2));
  }
  if (Array.isArray(d.reviews) && d.reviews.length) writeFileSync(join(root, 'content/reviews.json'), JSON.stringify(d.reviews, null, 2));
  console.log(`[pull-content] saved ${d.projects.length} project(s) and ${(d.reviews || []).length} review(s) into the build`);
} catch (e) { console.log('[pull-content] could not reach the content file, keeping files:', e.message); }
