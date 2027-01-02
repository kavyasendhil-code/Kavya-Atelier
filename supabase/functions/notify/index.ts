// Sends a push notification to every device Kavya has enabled, whenever a new enquiry is added.
// Triggered by a Database Webhook on public.enquiries (INSERT). Secrets needed:
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (e.g. mailto:you@example.com), WEBHOOK_SECRET
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const SECRET = Deno.env.get('WEBHOOK_SECRET') || '';
webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT')!, Deno.env.get('VAPID_PUBLIC_KEY')!, Deno.env.get('VAPID_PRIVATE_KEY')!);
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

// compare secrets without leaking how many characters matched
function same(a: string, b: string) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] || 0) ^ (y[i] || 0);
  return d === 0;
}
const clip = (s: unknown, n: number) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, n);
const UUID = /^[0-9a-f-]{36}$/i;

Deno.serve(async (req) => {
  if (req.method !== 'POST' || SECRET.length < 16 || !same(req.headers.get('x-webhook-secret') || '', SECRET)) return new Response('no', { status: 401 });
  let body: any; try { body = await req.json(); } catch { return new Response('bad', { status: 400 }); }
  const e = body && body.type === 'INSERT' && body.table === 'enquiries' ? body.record : null;
  if (!e || !UUID.test(String(e.id))) return new Response('ignored');
  const wa = e.source === 'whatsapp';
  const title = wa ? 'You might have a WhatsApp enquiry' : e.kind === 'vendor' ? 'New vendor enquiry' : 'New client enquiry';
  const text = wa ? (e.project ? 'Someone tapped WhatsApp on ' + clip(e.project, 60) + '. Check your WhatsApp.' : 'Someone tapped WhatsApp. Check your WhatsApp.')
    : [clip(e.name, 50), clip(e.type || e.supply, 40), clip(e.location, 40)].filter(Boolean).join(' · ') || 'Open the dashboard to read it';
  const payload = JSON.stringify({ title, body: text, url: '/dashboard/#/enquiries/' + e.id, tag: 'enquiry-' + e.id });
  // only devices of someone who is an owner right now
  const { data: owners, error: e1 } = await db.from('owners').select('user_id');
  if (e1) return new Response('owners not readable', { status: 500 });
  const { data: subs, error: e2 } = await db.from('push_subscriptions').select('id, subscription').in('user_id', (owners || []).map((o) => o.user_id));
  if (e2) return new Response('devices not readable', { status: 500 });
  await Promise.all((subs || []).map(async (s) => {
    try { await webpush.sendNotification(s.subscription, payload); }
    catch (err) { if (err.statusCode === 404 || err.statusCode === 410) await db.from('push_subscriptions').delete().eq('id', s.id); }
  }));
  return new Response('sent');
});
