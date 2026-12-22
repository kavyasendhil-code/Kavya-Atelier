/* Sends enquiries to the dashboard database (Supabase) and logs WhatsApp button taps. Does nothing until supabase-config.js is filled. */
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './supabase-config.js';

export const leadsOn = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export async function sendLead(row) {
  if (!leadsOn) return false;
  try {
    const r = await fetch(SUPABASE_URL + '/rest/v1/enquiries', {
      method: 'POST', keepalive: true,
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + SUPABASE_ANON_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(row),
    });
    if (r.ok) return true;
    // the database already has an identical enquiry from the last 10 minutes (double click): that counts as sent
    try { const j = await r.json(); if (j && j.code === '54000' && /duplicate/.test(j.message || '')) return true; } catch { /* not json */ }
    return false;
  } catch { return false; }
}

/* Any tap on a wa.me link becomes a "WhatsApp" enquiry in the dashboard (once per page every 2 minutes, so repeat taps don't spam her). */
export function trackWhatsApp(projectName) {
  if (!leadsOn) return;
  let last = 0;
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href*="wa.me"]');
    if (!a || Date.now() - last < 120000) return;
    last = Date.now();
    sendLead({ source: 'whatsapp', kind: 'whatsapp', page: location.pathname + location.search,
      project: (typeof projectName === 'function' ? projectName() : projectName) || document.title.replace(/ [—|-] Kavya Atelier.*/, ''),
      message: 'Tapped a WhatsApp button' });
  }, true);
}
