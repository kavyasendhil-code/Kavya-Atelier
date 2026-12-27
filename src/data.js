// What Kavya publishes in the dashboard reaches visitors as ONE small JSON file in public storage (served from a CDN),
// so a visitor never makes the database run a query. The dashboard rewrites that file after every project/review change.
// Order of preference: fresh browser copy -> the CDN file -> the last copy this browser saw -> the files shipped with the site.
import { SUPABASE_URL } from './supabase-config.js';

const KEY = 'ka-content-v1', FRESH_MS = 30 * 1000;   // only long enough to make clicking from page to page instant
const reloaded = () => { try { return performance.getEntriesByType('navigation')[0].type === 'reload'; } catch { return false; } };

function readCache() { try { const c = JSON.parse(localStorage.getItem(KEY)); return c && c.d && Array.isArray(c.d.projects) ? c : null; } catch { return null; } }

export async function loadContent() {
  const cached = readCache();
  if (cached && !reloaded() && Date.now() - cached.t < FRESH_MS) return cached.d;   // moving between pages: instant. Reload always asks for the newest
  if (!SUPABASE_URL) return cached ? cached.d : null;
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), cached ? 3000 : 6000);   // on slow internet, wait rather than show old or sample projects
  try {
    const r = await fetch(`${SUPABASE_URL}/storage/v1/object/public/site/content.json`, { signal: ctl.signal, cache: 'no-cache' });
    if (r.ok) {
      const d = await r.json();
      if (d && Array.isArray(d.projects) && Array.isArray(d.reviews)) { try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), d })); } catch { /* storage full or blocked */ } return d; }
    }
  } catch { /* offline or slow */ } finally { clearTimeout(timer); }
  return cached ? cached.d : null;                                              // slow or down: show what this browser saw last
}

export const content = await loadContent();

/* Pictures Kavya replaced in the dashboard ("Site pictures"). Only our own storage addresses are accepted. */
export const siteImages = (() => {
  const out = {}, src = content && content.images;
  const phone = matchMedia('(max-width: 767px)').matches;   // phones can have their own picture for each slot (stored as "<slot>-m")
  const ok = (u) => typeof u === 'string' && SUPABASE_URL && u.startsWith(SUPABASE_URL + '/storage/');
  if (src && typeof src === 'object') for (const k of Object.keys(src)) {
    if (k.endsWith('-m')) continue;
    const m = src[k + '-m'], l = src[k];
    out[k] = phone && ok(m) ? m : ok(l) ? l : '';
    if (!out[k]) delete out[k];
  }
  if (src && typeof src === 'object' && phone) for (const k of Object.keys(src)) if (k.endsWith('-m') && ok(src[k]) && !out[k.slice(0, -2)]) out[k.slice(0, -2)] = src[k];
  return out;
})();
for (const img of document.querySelectorAll('img[data-site-img]')) { const u = siteImages[img.dataset.siteImg]; if (u) img.src = u; }
