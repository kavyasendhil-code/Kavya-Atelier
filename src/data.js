// What Kavya publishes in the dashboard reaches visitors as ONE small JSON file in public storage (served from a CDN),
// so a visitor never makes the database run a query. The dashboard rewrites that file after every project/review change.
// Order of preference: fresh browser copy -> the CDN file -> the last copy this browser saw -> the files shipped with the site.
import { SUPABASE_URL } from './supabase-config.js';

const KEY = 'ka-content-v1', FRESH_MS = 5 * 60 * 1000, WAIT_MS = 1500;

function readCache() { try { const c = JSON.parse(localStorage.getItem(KEY)); return c && c.d && Array.isArray(c.d.projects) ? c : null; } catch { return null; } }

export async function loadContent() {
  const cached = readCache();
  if (cached && Date.now() - cached.t < FRESH_MS) return cached.d;          // returning visitor: instant, no network
  if (!SUPABASE_URL) return cached ? cached.d : null;
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), WAIT_MS);
  try {
    const r = await fetch(`${SUPABASE_URL}/storage/v1/object/public/site/content.json`, { signal: ctl.signal });
    if (r.ok) {
      const d = await r.json();
      if (d && Array.isArray(d.projects) && Array.isArray(d.reviews)) { try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), d })); } catch { /* storage full or blocked */ } return d; }
    }
  } catch { /* offline or slow */ } finally { clearTimeout(timer); }
  return cached ? cached.d : null;                                              // slow or down: show what this browser saw last
}

export const content = await loadContent();
