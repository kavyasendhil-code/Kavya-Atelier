/* Kavya Atelier dashboard: enquiries (website forms + WhatsApp taps), projects, reviews, notifications.
   Talks to Supabase. With no keys in config.js it runs in DEMO mode (sample data, nothing is saved anywhere). */
import { editImage } from '/dashboard/editor.js';
const C = window.KA_CONFIG || {};
const DEMO = !C.supabaseUrl || !C.supabaseAnonKey;
const $ = (s, r = document) => r.querySelector(s);
// a plain copy of our data; older browsers have no structuredClone, and without this a project would silently not open there
const clone = (x) => (typeof structuredClone === 'function' ? structuredClone(x) : x === undefined ? x : JSON.parse(JSON.stringify(x)));
const esc = (s = '') => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
// anything that goes into a CSS url(...) or a link: only http(s), blob: or a site path, with every risky character encoded
const safeUrl = (u) => { u = String(u ?? '').trim(); return /^(https:\/\/|http:\/\/localhost|blob:|\/[^/])/.test(u) ? u.replace(/["'()\\\s<>]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')) : ''; };
const bg = (u) => (safeUrl(u) ? `background-image:url('${safeUrl(u)}')` : '');
const telOk = (p) => (/^[0-9+()\-\s.]{5,40}$/.test(String(p || '')) ? String(p).trim() : '');
const mailOk = (m) => (/^[^\s@<>"'?&=,;]+@[^\s@<>"'?&=,;]+\.[^\s@<>"'?&=,;]+$/.test(String(m || '')) ? String(m).trim() : '');
const ic = (d) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICONS = {
  inbox: ic('<path d="M3 13h5l1.5 3h5L16 13h5"/><path d="M5 5h14l2 8v6H3v-6z"/>'),
  folder: ic('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
  star: ic('<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8 6.8 19.6l1-5.8L3.5 9.7l5.9-.9z"/>'),
  gear: ic('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  back: ic('<path d="m15 18-6-6 6-6"/>'),
  wa: ic('<path d="M3 21l1.6-4.7A8.5 8.5 0 1 1 8 19.5z"/><path d="M9 9.5c.3 2 2.5 4.2 4.5 4.5l1.3-1.3-2-1-.8.7c-.8-.4-1.6-1.2-2-2l.7-.8-1-2z"/>'),
  phone: ic('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'),
  mail: ic('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>'),
  plus: ic('<path d="M12 5v14M5 12h14"/>'),
  service: ic('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
  image: ic('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-8 8"/>'),
};

/* ================= data layer ================= */
const now = Date.now(), ago = (m) => new Date(now - m * 60000).toISOString();
const demoDb = {
  enquiries: [
    { id: 'd1', created_at: ago(7), source: 'form', kind: 'client', name: 'Ritika Menon', phone: '9840012345', email: 'ritika@example.com', type: 'Home', budget: '₹25–50 lakh', timeline: '3–6 months', location: 'Adyar, Chennai', area: '2,100 sq ft', message: 'We have bought a 30-year-old house and want to rebuild the ground floor with a courtyard. Could we meet this week?', status: 'new', page: '/enquiry.html' },
    { id: 'd2', created_at: ago(55), source: 'whatsapp', kind: 'whatsapp', project: 'Fashion Wonder', message: 'Tapped a WhatsApp button', page: '/project.html?p=fashion-wonder', status: 'new' },
    { id: 'd3', created_at: ago(60 * 26), source: 'form', kind: 'vendor', name: 'Hari Stone Works', phone: '9791100022', email: 'hari@stoneworks.in', supply: 'Stone & tiles', company: 'Hari Stone Works', message: 'We supply Kota, Athangudi and Italian marble. Happy to share a catalogue.', status: 'contacted', page: '/enquiry.html' },
    { id: 'd4', created_at: ago(60 * 24 * 4), source: 'form', kind: 'client', name: 'Vikram S', phone: '9444455555', type: 'Other: Clinic', budget: '₹10–25 lakh', timeline: 'Within 3 months', location: 'Velachery', message: 'Small dental clinic fit-out.', status: 'closed', page: '/enquiry.html', notes: 'Quoted 18L. Went with another studio.' },
  ],
  projects: [
    { id: 'p1', slug: 'fashion-wonder', title: 'Fashion Wonder', published: true, sort_order: 1, data: { year: '2025', category: 'Retail', type: 'Interior Design', cardImage: '', summary: 'A boutique that feels like a wardrobe you walk into.', gallery: [], siteImages: [], videos: [], reviewName: 'Anita Rao', reviewRole: 'Founder of Fashion Wonder', reviewQuote: 'We came in with a space and an idea.' } },
    { id: 'p2', slug: 'sage-studio', title: 'Sage Studio', published: true, sort_order: 2, data: { year: '2025', category: 'Workspace', type: 'Interior Design', cardImage: '', summary: 'A calm, open creative workspace.', gallery: [], siteImages: [], videos: [] } },
  ],
  reviews: [
    { id: 'r1', name: 'Anita Rao', role: 'Founder of Fashion Wonder', quote: 'We came in with a space and an idea. What we got back felt like a wardrobe you could walk into.', project: 'Fashion Wonder', published: true, sort_order: 1 },
  ],
  push_subscriptions: [],
  site_images: [],
  audit_log: [{ id: 3, at: ago(30), action: 'UPDATE', table_name: 'projects', detail: { title: 'Fashion Wonder', changed: ['data'] } }, { id: 2, at: ago(300), action: 'UPDATE', table_name: 'enquiries', detail: { title: 'Hari Stone Works', changed: ['status'] } }, { id: 1, at: ago(2000), action: 'INSERT', table_name: 'reviews', detail: { title: 'Anita Rao' } }],
};
/* Some files arrive with no type (the browser could not tell what they are). Work it out from the name; convert other picture kinds
   Chrome can read; and explain clearly when it is a kind we cannot use (iPhone HEIC). */
const EXT_TYPE = { jpg: 'image/jpeg', jpeg: 'image/jpeg', jfif: 'image/jpeg', jpe: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif', mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime' };
const OK_TYPES = new Set(Object.values(EXT_TYPE));
async function normalizeFile(file) {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (/heic|heif/i.test(file.type) || /^(heic|heif)$/.test(ext)) throw new Error('“' + file.name + '” is an iPhone HEIC photo, which websites can’t show. Please export or save it as a JPG and upload that.');
  let type = OK_TYPES.has(file.type) ? file.type : EXT_TYPE[ext] || '';
  if (!type && (file.type.startsWith('image/') || !file.type)) {                       // other picture kinds (bmp, tiff, svg-less): redraw as WebP if the browser can read it
    try {
      const bmp = await createImageBitmap(file), c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0);
      const blob = await new Promise((res) => c.toBlob(res, 'image/webp', 0.9));
      if (blob) return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' });
    } catch { /* fall through to the message below */ }
  }
  if (!type) throw new Error('“' + file.name + '” is not a picture or video type the website can use. Please use a JPG, PNG or WebP picture (or an MP4 video).');
  return type === file.type ? file : new File([file], file.name, { type });
}

/* Pictures are shrunk before upload (long edge 2200 px, WebP/JPEG ~82%). Visitors download these, so a 6 MB phone photo would cost
   bandwidth on every view; the shrunk copy looks the same on screen and is usually under 400 KB. Every picture is redrawn, also small ones:
   that removes hidden details a phone stores inside a photo, such as the place where it was taken. */
async function shrink(file) {
  if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type)) return file;
  const q = file.size < 150 * 1024 ? 0.92 : 0.82;
  try {
    const bmp = await createImageBitmap(file), k = Math.min(1, 2200 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close && bmp.close();
    let blob = await new Promise((res) => c.toBlob(res, 'image/webp', q));
    if (!blob || blob.type !== 'image/webp') blob = await new Promise((res) => c.toBlob(res, 'image/jpeg', q));   // Safari can't write WebP
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + (blob.type === 'image/webp' ? '.webp' : '.jpg'), { type: blob.type });
  } catch { return file; }
}

/* The website reads ONE cached JSON file (not the database), so after every project/review change we rewrite it. */
let siteChain = Promise.resolve(true), siteBusy = 0;
async function publishSite() {
  const [p, r, im] = await Promise.all([
    sb.from('projects').select('slug,title,published,sort_order,data').eq('published', true).order('sort_order'),
    sb.from('reviews').select('name,role,quote,photo,project,sort_order').eq('published', true).order('sort_order'),
    sb.from('site_images').select('slot,url')]);
  if (p.error || r.error) throw (p.error || r.error);
  if (im.error && !/PGRST205|42P01/.test(im.error.code || '')) throw im.error;          // table not created yet: no replaced pictures, nothing else breaks
  const images = Object.fromEntries((im.data || []).map((x) => [x.slot, x.url]));
  const body = JSON.stringify({ v: 1, at: new Date().toISOString(), projects: p.data, reviews: r.data, images });
  const { error } = await sb.storage.from('site').upload('content.json', new Blob([body], { type: 'application/json' }), { upsert: true, cacheControl: '60', contentType: 'application/json' });
  if (error) throw error;
  try { localStorage.removeItem('ka-content-v1'); } catch { /* blocked */ }   // so this browser shows the new version of the website at once
}
/* One update at a time, in order, so an older copy can never overwrite a newer one. Resolves true/false, never throws. */
function refreshSite() {
  if (DEMO) return Promise.resolve(true);
  siteBusy++;
  siteChain = siteChain.then(async () => {
    try { await publishSite(); S.siteErr = ''; return true; }
    catch (e) { console.error(e); S.siteErr = e.message || 'failed'; toast('Saved, but the website is not updated yet', 'Open Settings and tap “Update website now”.', '#/settings', true); return false; }
    finally { siteBusy--; }
  });
  return siteChain;
}
/* A project or review deleted for good takes its uploaded files with it, except files that anything else still uses.
   If that cannot be checked, nothing is removed. */
const mediaIn = (x) => { const base = C.supabaseUrl + '/storage/v1/object/public/media/'; return [...new Set((JSON.stringify(x || '').match(/https:\/\/[^"\\\s]+/g) || []).filter((u) => u.startsWith(base)).map((u) => decodeURIComponent(u.slice(base.length).split(/[?#]/)[0])))]; };
async function removeFiles(row) {
  const files = mediaIn(row); if (!files.length) return;
  const rest = await Promise.all([sb.from('projects').select('data'), sb.from('reviews').select('photo'), sb.from('site_images').select('url')]);
  if (rest.some((r) => r.error || !r.data)) return;
  const used = new Set(mediaIn([rest.map((r) => r.data), Object.values(S.drafts)])), unused = files.filter((f) => !used.has(f));
  if (unused.length) { const { error } = await sb.storage.from('media').remove(unused); if (error) throw error; }
}
let sb = null, listeners = [];
const api = {
  async list(t) {
    if (DEMO) return clone(demoDb[t]).sort(t === 'enquiries' ? (a, b) => b.created_at.localeCompare(a.created_at) : (a, b) => a.sort_order - b.sort_order);
    if (t !== 'enquiries') { const { data, error } = await sb.from(t).select('*').order('sort_order'); if (error) throw error; return data; }
    const all = new Map();   // the database hands out at most 1000 rows at a time: keep asking until there are no more
    for (let from = 0; ; ) {
      const { data, error, count } = await sb.from(t).select('*', { count: 'exact' }).order('created_at', { ascending: false }).order('id').range(from, from + 999);
      if (error) throw error; data.forEach((x) => all.set(x.id, x)); from += data.length; if (!data.length || from >= (count || 0)) return [...all.values()];
    }
  },
  async save(t, row) {
    if (DEMO) { const l = demoDb[t]; if (row.id) { Object.assign(l.find((x) => x.id === row.id), row); } else { row = { ...row, id: 'n' + Math.random().toString(36).slice(2, 8), created_at: new Date().toISOString() }; l.push(row); } return row; }
    const { data, error } = row.id ? await sb.from(t).update(row).eq('id', row.id).select().single() : await sb.from(t).insert(row).select().single();
    if (error) throw error; if (t === 'projects' || t === 'reviews') await refreshSite(); return data;
  },
  async del(t, id, row) {
    if (DEMO) { demoDb[t] = demoDb[t].filter((x) => x.id !== id); return; }
    const { error } = await sb.from(t).delete().eq('id', id); if (error) throw error;
    if (t === 'projects' || t === 'reviews') { if (await refreshSite()) await removeFiles(row).catch((x) => console.error(x)); }
  },
  async upload(file) {
    if (DEMO) return URL.createObjectURL(file);
    file = await normalizeFile(file);
    file = await shrink(file);
    const ext = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/avif': 'avif', 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' }[file.type] || (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = new Date().getFullYear() + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.' + ext;
    const { error } = await sb.storage.from('media').upload(path, file, { cacheControl: '31536000', contentType: file.type });
    if (error) throw error; return sb.storage.from('media').getPublicUrl(path).data.publicUrl;
  },
  onNewEnquiry(fn) { listeners.push(fn); },
};

/* ================= state ================= */
const S = { drafts: {}, pics: {}, audit: [], devices: [], endpoint: '', enquiries: [], projects: [], reviews: [], filter: 'new', route: [], user: null, draft: null, pushOn: false };
const STATUS = { new: 'New', contacted: 'Contacted', followup: 'Follow up', closed: 'Completed' };
const unread = () => S.enquiries.filter((e) => e.status === 'new').length;
/* Follow-up plan: after Kavya contacts someone, a reminder every 3 days for a month (30 days from the first contact). */
const DAY = 864e5, GAP = 3, SPAN = 30;
const planOn = (e) => !!e.follow_up_at && e.status !== 'closed' && e.status !== 'new';
const dueNow = (e) => planOn(e) && new Date(e.follow_up_at) <= Date.now();
const dueCount = () => S.enquiries.filter(dueNow).length;
const dayDiff = (iso) => Math.round((new Date(new Date(iso).toDateString()) - new Date(new Date().toDateString())) / DAY);
const dueText = (e) => { const d = dayDiff(e.follow_up_at); return d < 0 ? `Overdue ${-d} day${d === -1 ? '' : 's'}` : d === 0 ? 'Due today' : d === 1 ? 'Tomorrow' : `In ${d} days`; };
const dmy = (iso) => new Date(iso).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const planFields = (e) => ({ contacted_at: e.contacted_at || null, follow_up_at: e.follow_up_at || null, follow_up_until: e.follow_up_until || null, follow_ups_done: e.follow_ups_done || 0 });
function startPlan(e, firstGapDays = GAP) {
  const now = Date.now();
  e.contacted_at = e.contacted_at || new Date(now).toISOString();
  e.follow_up_until = e.follow_up_until || new Date(new Date(e.contacted_at).getTime() + SPAN * DAY).toISOString();
  e.follow_up_at = new Date(now + firstGapDays * DAY).toISOString();
  e.follow_ups_done = e.follow_ups_done || 0;
}
const when = (iso) => {
  const m = Math.round((Date.now() - new Date(iso)) / 60000);
  if (m < 1) return 'just now'; if (m < 60) return m + ' min ago'; if (m < 1440) return Math.round(m / 60) + ' h ago';
  if (m < 2880) return 'yesterday'; return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};
const full = (iso) => new Date(iso).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const plainText = (s) => { try { return decodeURIComponent(s); } catch { return s; } };   // a broken address in a junk enquiry must not stop it from opening
const pageLabel = (p) => {
  if (!p) return '';
  const path = String(p).split('?')[0].replace(/\.html$/, '').replace(/\/+$/, '') || '/';
  const names = { '/': 'Home page', '/enquiry': 'Enquiry page on the website', '/work': 'Our Work page', '/project': 'Project page', '/privacy': 'Privacy page' };
  const base = names[path] || path;
  const proj = /[?&]p=([^&]+)/.exec(String(p));
  return path === '/project' && proj ? 'Project page: ' + plainText(proj[1]).replace(/-/g, ' ') : base;
};
const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70).replace(/-+$/, '') || 'project';   // a name with no English letters still needs a page address
const freeSlug = (title) => { const base = slugify(title), used = new Set(S.projects.map((p) => p.slug)); let s = base, n = 2; while (used.has(s)) s = base + '-' + n++; return s; };
const waNumber = (p = '') => { const d = String(p).replace(/\D/g, ''); return d.length === 10 ? '91' + d : d; };
const toast = (title, body = '', href = '', err = false) => {
  const t = document.createElement(href ? 'a' : 'div'); t.className = 'toast' + (err ? ' toast--err' : ''); if (href) t.href = href;
  t.innerHTML = `<b>${esc(title)}</b>${body ? `<span>${esc(body)}</span>` : ''}`; $('#toasts').appendChild(t); setTimeout(() => t.remove(), err ? 6500 : 5500);
};

/* ================= views ================= */
let failStreak = 0, lockUntil = 0;
function loginView(msg = '') {
  $('#app').innerHTML = `<main class="login"><div class="login__box">
    <div class="login__logo"><img src="/ka-mark.png" alt="Kavya Atelier"><span>Studio dashboard</span></div>
    <form id="lf"><label class="f">Email<input class="in" type="email" name="email" autocomplete="username" required></label>
    <label class="f">Password<input class="in" type="password" name="pw" autocomplete="current-password" required></label>
    <p class="err" id="lerr">${esc(msg)}</p><button class="btn" type="submit">Sign in</button>
    <button class="btn btn--ghost" type="button" id="forgot">Forgot password?</button></form></div></main>`;
  $('#lf').onsubmit = async (e) => {
    e.preventDefault(); const f = e.target, err = $('#lerr'); err.textContent = '';
    const wait = Math.ceil((lockUntil - Date.now()) / 1000);
    if (wait > 0) { err.textContent = `Too many tries. Please wait ${wait} seconds.`; return; }
    const { error } = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.pw.value });
    if (error) { failStreak++; if (failStreak >= 5) { lockUntil = Date.now() + Math.min(300, 15 * 2 ** (failStreak - 5)) * 1000; } err.textContent = 'That email or password is not right.'; }
    else failStreak = 0;
  };
  $('#forgot').onclick = async () => {
    const email = $('#lf').email.value.trim(), err = $('#lerr'); if (!email) { err.textContent = 'Type your email above first.'; return; }
    await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/dashboard/' }).catch(() => {});
    err.style.color = 'inherit'; err.textContent = 'If that email has an account, we have sent a link to reset the password. It expires soon.';   // same answer either way
  };
}
/* Every way out of the dashboard goes through here. Without internet the normal sign-out fails, so then this browser's login is cleared directly. */
async function leave(msg = '') {
  const out = async (o) => { try { return (await sb.auth.signOut(o) || {}).error; } catch (x) { return x; } };
  if (await out()) { await out({ scope: 'local' }); try { Object.keys(localStorage).filter((k) => /^sb-.*-auth-token/.test(k)).forEach((k) => localStorage.removeItem(k)); } catch { /* blocked */ } }
  clearData(); loginView(msg);
}
function clearData() { S.user = null; Object.assign(S, { enquiries: [], projects: [], reviews: [], audit: [], devices: [] }); if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {}); try { sb.removeAllChannels(); } catch { /* nothing open */ } }
function recoveryView() {
  $('#app').innerHTML = `<main class="login"><div class="login__box"><div class="login__logo"><img src="/ka-mark.png" alt="Kavya Atelier"><span>Choose a new password</span></div>
    <form id="rf2"><label class="f">New password <small>At least 12 characters. A few random words is best.</small><input class="in" type="password" name="p1" autocomplete="new-password" minlength="12" required></label>
    <label class="f">Type it again<input class="in" type="password" name="p2" autocomplete="new-password" minlength="12" required></label>
    <p class="err" id="lerr"></p><button class="btn" type="submit">Save password</button></form></div></main>`;
  $('#rf2').onsubmit = async (e) => {
    e.preventDefault(); const f = e.target, err = $('#lerr');
    if (f.p1.value.length < 12) { err.textContent = 'Please use at least 12 characters.'; return; }
    if (f.p1.value !== f.p2.value) { err.textContent = 'The two passwords are different.'; return; }
    const { error } = await sb.auth.updateUser({ password: f.p1.value });
    if (error) { err.textContent = 'Could not save: ' + error.message; return; }
    const { error: e2 } = await sb.from('push_subscriptions').delete().neq('endpoint', '');   // a device someone else added must stop getting enquiries too
    history.replaceState(null, '', '/dashboard/'); await leave('Password changed. Please sign in.' + (e2 ? ' Then open Settings and remove any device you do not know.' : ' Notifications are now off on every device: turn them on again in Settings.'));
  };
}

const NAV = [['enquiries', 'Enquiries', ICONS.inbox], ['services', 'Services', ICONS.service], ['projects', 'Projects', ICONS.folder], ['reviews', 'Reviews', ICONS.star], ['pictures', 'Site pictures', ICONS.image], ['settings', 'Settings', ICONS.gear]];
function draftBanner() {
  const here = S.route.slice(0, 2).join('/');
  return Object.entries(S.drafts).filter(([k, d]) => k !== here && d._dirty).map(([k, d]) => {
    const what = d._t === 'projects' ? 'project' : 'review', name = d.title || d.name || (d._id === 'new' ? 'new ' + what : what);
    return `<div class="draftbar"><span>Unsaved changes in the ${what} <b>${esc(name)}</b></span><a class="btn btn--sage" href="#/${k}">Continue</a><button type="button" class="btn btn--ghost" data-act="drop-draft" data-k="${esc(k)}">Discard</button></div>`;
  }).join('');
}
function shell(inner, active) {
  const links = NAV.map(([k, l, i]) => `<a href="#/${k}" class="${active === k ? 'on' : ''}">${i}<span>${l}</span>${k === 'enquiries' ? `<b class="badge" data-n="${unread() + dueCount()}">${unread() + dueCount() || ''}</b>` : ''}</a>`).join('');
  return `<div class="shell"><aside class="side"><a class="side__logo" href="#/enquiries" aria-label="Kavya Atelier dashboard"><img src="/ka-mark.png" alt="KA"><span>Dashboard</span></a><nav class="nav">${links}</nav>
    <div class="side__foot">${DEMO ? '<span class="demo-pill">Demo mode · sample data</span>' : ''}<div class="me"><i>K</i><div>Kavya<small>${DEMO ? 'DEMO' : 'ADMIN'}</small></div></div></div></aside>
    <main class="main"><header class="top"><a class="top__logo" href="#/enquiries" aria-label="Kavya Atelier dashboard"><img src="/ka-mark.png" alt="KA"></a>${DEMO ? '<span class="demo-pill" style="margin:0">Demo</span>' : ''}</header>${draftBanner()}${inner}</main>
    <nav class="dock" aria-label="Dashboard">${links}</nav></div>`;
}

function enquiryRow(e, activeId) {
  const wa = e.source === 'whatsapp', title = wa ? 'Possible WhatsApp enquiry' : (e.name || 'Unnamed');
  const sub = wa ? (e.project ? 'Tapped WhatsApp on: ' + e.project : 'Tapped WhatsApp on the website') : [e.type || e.supply, e.location].filter(Boolean).join(' · ') || (e.message || '').slice(0, 60);
  const init = wa ? 'WA' : (e.name || '?').trim().slice(0, 1).toUpperCase();
  return `<a class="row ${e.status === 'new' ? 'unread' : ''} ${activeId === e.id ? 'on' : ''}" href="#/enquiries/${e.id}">
    <div class="ava ${wa ? 'ava--wa' : e.kind === 'vendor' ? 'ava--vendor' : ''}">${esc(init)}</div>
    <div style="min-width:0"><div class="row__t">${esc(title)}</div><div class="row__s">${esc(sub)}</div></div>
    <div class="row__m"><span>${when(e.created_at)}</span>${e.status === 'new' ? '<i class="dot" title="New"></i>' : planOn(e) ? `<span class="chip chip--${dueNow(e) ? 'due' : 'followup'}">${dueText(e)}</span>` : `<span class="chip chip--${e.status}">${STATUS[e.status] || e.status}</span>`}</div></a>`;
}

function enquiryDetail(e) {
  const wa = e.source === 'whatsapp';
  const facts = [['Type', wa ? 'WhatsApp (unconfirmed)' : e.kind === 'vendor' ? 'Vendor' : 'Client'], ['Received', full(e.created_at)], ['Phone', e.phone], ['Email', e.email], ['Looking for', e.type], ['Supplies', e.supply],
    ['Company', e.company], ['Budget', e.budget], ['Timeline', e.timeline], ['Location', e.location], ['Area', e.area], ['Project viewed', e.project], ['Sent from', pageLabel(e.page)]].filter((x) => x[1]);
  const n = waNumber(e.phone);
  return `<a class="back" href="#/enquiries">${ICONS.back} All enquiries</a>
  <section class="panel"><span class="chip ${wa ? 'chip--wa' : 'chip--' + e.status}">${wa ? 'WHATSAPP' : e.kind.toUpperCase()}</span>
    <h2 style="margin-top:10px">${esc(wa ? 'You might have a WhatsApp enquiry' : e.name || 'Unnamed')}</h2>
    <dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    ${wa ? '<p class="msg">A visitor tapped a WhatsApp button on the website. We can’t confirm they actually sent a message, and WhatsApp doesn’t tell us their number or what they typed. Check your WhatsApp for a new chat around this time.</p>' : (e.message ? `<p class="msg">${esc(e.message)}</p>` : '')}
    <div class="actions">
      ${n ? `<a class="btn btn--wa" target="_blank" rel="noopener" href="https://wa.me/${n}">${ICONS.wa} WhatsApp</a>` : ''}
      ${telOk(e.phone) ? `<a class="btn btn--sage" href="tel:${esc(telOk(e.phone))}">${ICONS.phone} Call</a>` : ''}
      ${mailOk(e.email) ? `<a class="btn btn--ghost" href="mailto:${esc(mailOk(e.email))}">${ICONS.mail} Email</a>` : ''}
    </div>
    ${e.status === 'new' ? `<button class="btn" data-act="status" data-id="${e.id}" data-v="contacted" style="margin:0 0 14px">✓ I have contacted them</button>` : ''}
    ${planOn(e) ? `<div class="plan ${dueNow(e) ? 'plan--due' : ''}"><b>${dueNow(e) ? 'Time to follow up' : 'Next follow-up'}: ${esc(dmy(e.follow_up_at))} <span>(${esc(dueText(e))})</span></b>
      <p>Follow-up ${(e.follow_ups_done || 0) + 1} · a reminder every ${GAP} days until ${esc(dmy(e.follow_up_until))}.</p>
      <div class="plan__b"><button class="btn" data-act="followed-up" data-id="${e.id}">✓ I followed up</button><button class="btn btn--ghost" data-act="stop-plan" data-id="${e.id}">Stop follow-ups</button></div></div>`
      : (e.status === 'contacted' || e.status === 'followup') && e.follow_up_until ? `<p class="hint">The month of follow-ups has finished. Mark this enquiry as Completed, or set Follow up to start again.</p>` : ''}
    <label class="f">Status</label>
    <div class="seg" role="group" aria-label="Status" style="margin:6px 0 18px;flex-wrap:wrap">${Object.keys(STATUS).map((k) => `<button data-act="status" data-id="${e.id}" data-v="${k}" class="${e.status === k ? 'on' : ''}">${STATUS[k]}</button>`).join('')}</div>
    <label class="f">Your notes <small>Only you can see these.</small><textarea class="in" data-act="notes" data-id="${e.id}" placeholder="Called on Monday, site visit booked…">${esc(e.notes || '')}</textarea></label>
    <div style="margin-top:18px"><button class="btn btn--danger" data-act="del-enq" data-id="${e.id}">Delete enquiry</button></div>
  </section>`;
}

function enquiriesView(id) {
  const f = S.filter, all = S.enquiries;
  const list = all.filter((e) => f === 'all' || (f === 'whatsapp' ? e.source === 'whatsapp' : f === 'followup' ? planOn(e) : e.status === f))
    .sort((a, b) => (f === 'followup' ? new Date(a.follow_up_at) - new Date(b.follow_up_at) : 0));
  const today = all.filter((e) => Date.now() - new Date(e.created_at) < 864e5).length, week = all.filter((e) => Date.now() - new Date(e.created_at) < 6048e5).length;
  const sel = id && all.find((e) => e.id === id);
  const tab = (k, l, n) => `<button class="tab ${f === k ? 'on' : ''}" data-act="filter" data-v="${k}">${l}${n !== undefined ? ' · ' + n : ''}</button>`;
  const banner = !S.pushOn && !DEMO && 'Notification' in window ? `<div class="banner"><span><b>Get a notification on this device</b> when someone sends an enquiry, even when the dashboard is closed.</span><a class="btn btn--sage" href="#/settings">Turn on</a></div>` : '';
  return shell(`<div class="head ${sel ? 'm-hide' : ''}"><div><h1>Enquiries</h1><p>Everything clients and vendors send from the website, including WhatsApp taps.</p></div></div>
    ${sel ? '' : banner}
    <div class="stats ${sel ? 'm-hide' : ''}"><div class="stat stat--hot"><b>${unread()}</b><span>New</span></div><div class="stat"><b>${today}</b><span>Last 24 hours</span></div><div class="stat"><b>${week}</b><span>This week</span></div><div class="stat ${dueCount() ? 'stat--due' : ''}"><b>${dueCount()}</b><span>Follow-ups due</span></div></div>
    <div class="tabs ${sel ? 'm-hide' : ''}">${tab('new', 'New', unread())}${tab('contacted', 'Contacted', all.filter((e) => e.status === 'contacted').length)}${tab('followup', 'Follow up', all.filter(planOn).length)}${tab('closed', 'Completed', all.filter((e) => e.status === 'closed').length)}${tab('whatsapp', 'WhatsApp', all.filter((e) => e.source === 'whatsapp').length)}${tab('all', 'All', all.length)}</div>
    <div class="split ${sel ? 'split--detail' : ''}"><div class="list-col"><div class="list">${list.length ? list.map((e) => enquiryRow(e, id)).join('') : `<div class="empty"><b>Nothing here</b>${f === 'new' ? 'You are all caught up.' : 'No enquiries in this view.'}</div>`}</div></div>
    <div class="detail-col">${sel ? enquiryDetail(sel) : '<div class="empty"><b>Pick an enquiry</b>Its details, and your reply buttons, show here.</div>'}</div></div>`, 'enquiries');
}

const projCover = (p) => (p.data && p.data.cardImage) || '';
function projectsView() {
  return shell(`<div class="head"><div><h1>Projects</h1><p>Each project gets its own page on the website.</p></div><a class="btn" href="#/projects/new">${ICONS.plus} Add project</a></div>
    <div class="cards">${S.projects.map((p) => `<a class="pc" href="#/projects/${p.id}"><div class="pc__img" style="${bg(projCover(p))}">${projCover(p) ? '' : 'No cover yet'}</div>
    <div class="pc__b"><b>${esc(p.title)}</b><span>${esc([p.data.category, p.data.year].filter(Boolean).join(' · '))}</span><br><span class="chip ${p.published ? 'chip--contacted' : ''}">${p.published ? 'On website' : 'Hidden'}</span></div></a>`).join('') || '<div class="empty"><b>No projects yet</b>Add your first one.</div>'}</div>`, 'projects');
}

// pictures still uploading into a form: d._up counts them per field, so Save can wait for them
const upStart = (d, f) => { (d._up ||= {})[f] = (d._up[f] || 0) + 1; };
const upEnd = (d, f) => { d._up[f]--; };
const uploading = (d, f) => !!(d && d._up && (f ? d._up[f] : Object.values(d._up).some(Boolean)));
const isLay = (f) => f === 'gallery' || f === 'galleryMobile';
/* Before/after slider: baAfter = how many gallery pictures come before it ('' = after all of them). baAfterMobile is the same for phones ('' = same as laptop). */
const baKey = (f) => (f === 'galleryMobile' ? 'baAfterMobile' : 'baAfter');
const baSet = (v) => /^\d+$/.test(String(v ?? ''));
function baSpot(f) {   // where the slider really lands: it never splits two Half pictures that sit side by side (same rule as the project page)
  const D = S.draft.data, g = D[f] || [], v = baSet(D[baKey(f)]) ? D[baKey(f)] : D.baAfter;
  if (!baSet(v)) return g.length;
  let i = 0; while (i < g.length && i < +v) i += g[i].size === 'half' && g[i + 1] && g[i + 1].size === 'half' ? 2 : 1;
  return i;
}
function baMark(f) {   // the marker inside the live preview; only that marker is touched, so an open file picker keeps working
  const grid = $(`[data-media="${f}"] .lgrid`); if (!grid) return;
  const old = grid.querySelector('.lba'); if (old) old.remove();
  const D = S.draft.data; if (!D.beforeImage || !D.afterImage || !(D[f] || []).length) return;
  const m = document.createElement('div'); m.className = 'lba'; m.textContent = '◧ Before / after slider goes here';
  grid.insertBefore(m, grid.querySelector(`.lt[data-i="${baSpot(f)}"]`) || grid.querySelector('.lt--add'));
}
function baPlace() {
  const D = S.draft.data, n = (D.gallery || []).length, m = (D.galleryMobile || []).length || n;
  const opts = (count, cur, first) => { const c = baSet(cur) ? (+cur >= count && count ? 'end' : String(+cur)) : '';
    return `<option value="" ${c === '' ? 'selected' : ''}>${first}</option><option value="0" ${c === '0' ? 'selected' : ''}>Before all the pictures</option>${Array.from({ length: Math.max(0, count - 1) }, (_, k) => `<option value="${k + 1}" ${c === String(k + 1) ? 'selected' : ''}>After picture ${k + 1}</option>`).join('')}`; };
  const last = (count, cur) => `<option value="999" ${baSet(cur) && +cur >= count && count ? 'selected' : ''}>After all the pictures</option>`;
  return `<div class="two" id="baplace"><label class="f">Where it goes on the page<select class="in" data-f="baAfter">${opts(n, +D.baAfter >= n ? '' : D.baAfter, 'After all the pictures')}</select></label>
    <label class="f">Where it goes on phones<select class="in" data-f="baAfterMobile">${opts(m, D.baAfterMobile, 'Same as laptop')}${last(m, D.baAfterMobile)}</select></label></div>`;
}
function baSync() { const p = $('#baplace'); if (p) p.outerHTML = baPlace(); baMark('gallery'); baMark('galleryMobile'); }
function layoutBlock(f = 'gallery') {
  const items = S.draft.data[f] || (S.draft.data[f] = []);
  const tiles = items.map((g, i) => `<div class="lt lt--${g.size}" data-i="${i}"><div class="lt__img" style="${bg(g.src)}"></div>
    <button type="button" class="lt__h" aria-label="Drag to move" title="Drag to move">⠿</button>
    <div class="lt__bar"><button type="button" class="lt__sz ${g.size === 'full' ? 'on' : ''}" data-act="m-size" data-f="${f}" data-i="${i}" data-v="full">▭ Full width</button><button type="button" class="lt__sz ${g.size === 'half' ? 'on' : ''}" data-act="m-size" data-f="${f}" data-i="${i}" data-v="half">▯▯ Half (pairs up)</button>
    <button type="button" class="lt__e" data-act="img-edit" data-f="${f}" data-i="${i}">✎ Edit</button><select class="lt__n" data-act="m-pos" data-f="${f}" data-i="${i}" aria-label="Position">${items.map((_, k) => `<option value="${k}" ${k === i ? 'selected' : ''}>${k + 1}</option>`).join('')}</select><button type="button" class="lt__x" data-act="m-del" data-f="${f}" data-i="${i}" aria-label="Remove">✕</button></div></div>`).join('');
  return `<div data-media="${f}"><p class="hint">Drag a picture by its ⠿ handle to change the order. <b>Full width</b> runs across the whole page. Two <b>Half</b> pictures in a row sit side by side. The grid below is a live preview of the page.</p>
    <div class="lgrid">${tiles}<label class="lt lt--add ${uploading(S.draft, f) ? 'busy' : ''}">${uploading(S.draft, f) ? 'Uploading…' : '+ Add pictures'}<input type="file" hidden multiple accept="image/*" data-act="m-add" data-f="${f}" data-multi="1" data-kind="image"></label></div></div>`;
}
function mediaBlock(name, multi, kind = 'image') {
  if (isLay(name)) return layoutBlock(name);
  const items = multi ? (S.draft.data[name] || []) : (S.draft.data[name] ? [S.draft.data[name]] : []);
  const thumbs = items.map((u, i) => `<div class="thumb ${kind === 'video' ? 'thumb--vid' : ''}" style="${kind === 'image' ? bg(u) : ''}">${kind === 'video' ? 'Video' : ''}
    <button type="button" class="x" data-act="m-del" data-f="${name}" data-i="${i}" aria-label="Remove">✕</button>${kind === 'image' ? `<button type="button" class="e" data-act="img-edit" data-f="${name}" data-i="${multi ? i : -1}" aria-label="Edit picture">✎</button>` : ''}
    ${multi && i > 0 ? `<button type="button" class="l" data-act="m-mv" data-f="${name}" data-i="${i}" data-d="-1" aria-label="Move earlier">‹</button>` : ''}
    ${multi && i < items.length - 1 ? `<button type="button" class="r" data-act="m-mv" data-f="${name}" data-i="${i}" data-d="1" aria-label="Move later">›</button>` : ''}</div>`).join('');
  const showAdd = multi || !items.length;
  return `<div class="media" data-media="${name}">${thumbs}${showAdd ? `<label class="add ${uploading(S.draft, name) ? 'busy' : ''}">${uploading(S.draft, name) ? 'Uploading…' : kind === 'video' ? '+ Add video' : multi ? '+ Add pictures' : '+ Add picture'}<input type="file" hidden ${multi ? 'multiple' : ''} accept="${kind === 'video' ? 'video/*' : 'image/*'}" data-act="m-add" data-f="${name}" data-multi="${multi ? 1 : 0}" data-kind="${kind}"></label>` : ''}</div>`;
}

function projectForm(id) {
  const isNew = id === 'new';
  if (!S.draft || S.draft._id !== id || S.draft._t !== 'projects') {
    const p = isNew ? { title: '', published: true, sort_order: S.projects.length + 1, data: { year: String(new Date().getFullYear()), gallery: [], siteImages: [], videos: [] } } : clone(S.projects.find((x) => x.id === id));
    if (!p) return shell('<div class="empty"><b>Project not found</b></div>', 'projects');
    p.data.gallery = (Array.isArray(p.data.gallery) ? p.data.gallery : []).map((g) => (typeof g === 'string' ? { src: g, size: 'full' } : { src: g.src || g.image, size: g.size || 'full' })); p.data.galleryMobile = (Array.isArray(p.data.galleryMobile) ? p.data.galleryMobile : []).map((g) => (typeof g === 'string' ? { src: g, size: 'full' } : { src: g.src || g.image, size: g.size || 'full' })); p.data.siteImages ||= []; p.data.videos ||= []; p._id = id; p._t = 'projects'; S.draft = S.drafts['projects/' + id] = p;
  }
  const d = S.draft, D = d.data;
  const fld = (label, name, opts = {}) => `<label class="f">${label}${opts.hint ? `<small>${opts.hint}</small>` : ''}${opts.area ? `<textarea class="in" data-f="${name}" ${opts.root ? 'data-root="1"' : ''}>${esc(opts.root ? d[name] : D[name])}</textarea>` : `<input class="in" data-f="${name}" ${opts.root ? 'data-root="1"' : ''} value="${esc(opts.root ? d[name] : D[name])}" ${opts.list ? `list="${opts.list}"` : ''}>`}</label>`;
  return shell(`<a class="back" style="display:inline-flex" href="#/projects">${ICONS.back} Projects</a><div class="head"><h1>${isNew ? 'New project' : esc(d.title || 'Project')}</h1></div>
  <form class="form" id="pf" novalidate>
    <div class="sect" style="border:0;margin:0;padding:0">The basics</div>
    ${fld('Project name', 'title', { root: 1 })}
    <div class="two">${fld('Category', 'category', { list: 'cats' })}${fld('Type of work', 'type', { list: 'types' })}</div>
    <datalist id="cats"><option>Residence</option><option>Retail</option><option>Workspace</option><option>Hospitality</option></datalist><datalist id="types"><option>Interior Design</option><option>Architecture</option><option>Architecture & Interiors</option></datalist>
    <div class="two">${fld('Year', 'year')}${fld('Heading under the cover', 'heading', { hint: 'Optional. e.g. Interior Design & Retail' })}</div>
    <div class="two">${fld('Project type', 'segment', { hint: 'Optional. e.g. Fashion & Retail' })}${fld('Location', 'location', { hint: 'Optional. e.g. Chennai' })}</div>
    <label class="f">Cover picture <small>The picture on the home page card and at the top of the project page.</small></label>${mediaBlock('cardImage', false)}
    ${fld('Project overview', 'summary', { area: 1, hint: 'A few sentences. Leave a blank line between paragraphs.' })}
    <div class="sect">Pictures<small>Add many at once. Under each picture, choose its layout (Full width or Half) and drag the ⠿ handle to set the order.</small></div>
    <label class="f">More pictures of the project</label>${mediaBlock('gallery', true)}
    <div class="sect">Before and after<small>Optional. Leave both empty and the project page simply has no slider. One picture from before the work and one from after. Visitors slide between them, like on the Renovation card. It shows on the page once both pictures are added. Photos taken from the same spot look best.</small></div>
    <div class="two"><div><label class="f">Before picture</label>${mediaBlock('beforeImage', false)}</div><div><label class="f">After picture</label>${mediaBlock('afterImage', false)}</div></div>
    ${baPlace()}
    <p class="hint">Two Half pictures that sit side by side stay together, so the slider goes after the pair.</p>
    <div class="sect">On phones<small>Optional. Phone screens are tall and narrow, so you can use different pictures, a different order and different layouts there. Anything you leave empty falls back to the laptop version.</small></div>
    <label class="f">Cover picture for phones <small>Used instead of the cover above on phones.</small></label>${mediaBlock('cardImageMobile', false)}
    <label class="f">Pictures for phones <small>Its own order and layout. <button type="button" class="btn btn--ghost" style="padding:4px 10px;font-size:12px" data-act="m-copy">Copy the laptop pictures here</button></small></label>${mediaBlock('galleryMobile', true)}
    <label class="f">Photos of us working at the site <small>These scroll sideways on the project page.</small></label>${mediaBlock('siteImages', true)}
    <div class="sect">Client review<small>Shown after the pictures.</small></div>
    <label class="f">Client's photo</label>${mediaBlock('reviewPhoto', false)}
    ${fld("Client's review", 'reviewQuote', { area: 1 })}
    <div class="two">${fld("Client's name", 'reviewName')}${fld("Client's role", 'reviewRole', { hint: 'e.g. Founder of Fashion Wonder' })}</div>
    <div class="sect">Process video<small>Optional. Shown after the review. Phone videos can carry the place where they were filmed: turn off location when sharing or exporting the video.</small></div>${mediaBlock('videos', true, 'video')}
    <div class="sect">Options</div>
    <label class="tog"><input type="checkbox" data-f="published" data-root="1" ${d.published ? 'checked' : ''}> Show on website</label>
    <p class="err" id="perr"></p>
    <div class="savebar"><button class="btn" type="submit" id="psave">${isNew ? 'Add project' : 'Save changes'}</button><a class="btn btn--ghost" href="#/projects" data-discard>Cancel</a>${isNew ? '' : '<button type="button" class="btn btn--danger" data-act="del-proj" style="margin-left:auto">Delete</button>'}</div>
  </form>`, 'projects');
}

function reviewsView() {
  return shell(`<div class="head"><div><h1>Reviews</h1><p>Client words shown on the home page.</p></div><a class="btn" href="#/reviews/new">${ICONS.plus} Add review</a></div>
    <div class="list" style="max-width:760px">${S.reviews.map((r) => `<a class="row" style="grid-template-columns:44px 1fr auto" href="#/reviews/${r.id}"><div class="ava">${esc((r.name || '?')[0])}</div><div style="min-width:0"><div class="row__t">${esc(r.name)}</div><div class="row__s">${esc(r.quote)}</div></div><span class="chip ${r.published ? 'chip--contacted' : ''}">${r.published ? 'Live' : 'Hidden'}</span></a>`).join('') || '<div class="empty"><b>No reviews yet</b>Add your first one.</div>'}</div>`, 'reviews');
}
function reviewForm(id) {
  const isNew = id === 'new';
  if (!S.draft || S.draft._id !== id || S.draft._t !== 'reviews') {
    const r = isNew ? { name: '', role: '', quote: '', photo: '', project: '', published: true, sort_order: S.reviews.length + 1 } : clone(S.reviews.find((x) => x.id === id));
    if (!r) return shell('<div class="empty"><b>Review not found</b></div>', 'reviews'); r._id = id; r._t = 'reviews'; S.draft = S.drafts['reviews/' + id] = r;
  }
  const d = S.draft;
  const fld = (l, n, area) => `<label class="f">${l}${area ? `<textarea class="in" data-f="${n}" data-root="1">${esc(d[n])}</textarea>` : `<input class="in" data-f="${n}" data-root="1" value="${esc(d[n])}">`}</label>`;
  d.data = d.data || {}; d.data.photo = d.photo || '';
  return shell(`<a class="back" style="display:inline-flex" href="#/reviews">${ICONS.back} Reviews</a><div class="head"><h1>${isNew ? 'New review' : 'Edit review'}</h1></div>
  <form class="form" id="rf" novalidate>${fld('Client\'s name', 'name')}${fld('Client\'s role', 'role')}${fld('Review', 'quote', 1)}${fld('Project it is about', 'project')}
    <label class="f">Client's photo</label>${mediaBlock('photo', false)}
    <label class="tog"><input type="checkbox" data-f="published" data-root="1" ${d.published ? 'checked' : ''}> Show on website</label><p class="err" id="perr"></p>
    <div class="savebar"><button class="btn" type="submit">${isNew ? 'Add review' : 'Save changes'}</button><a class="btn btn--ghost" href="#/reviews" data-discard>Cancel</a>${isNew ? '' : '<button type="button" class="btn btn--danger" data-act="del-rev" style="margin-left:auto">Delete</button>'}</div></form>`, 'reviews');
}

/* Every picture on the website that is not part of a project or review. `def` is the picture the site ships with. */
const SERVICE_SLOTS = [
  ['service-1', 'Architecture', 'The picture on the Architecture card.', ''],
  ['service-2', 'Interior Design', 'The picture on the Interior Design card.', ''],
  ['service-3-before', 'Renovation: before', 'The “before” side of the Renovation slider.', ''],
  ['service-3-after', 'Renovation: after', 'The “after” side of the Renovation slider.', ''],
  ['service-4', 'Project Management', 'The picture on the Project Management card.', ''],
];
const SLOTS = [
  ['hero', 'Home page: big background', 'The full-screen picture behind “Kavya Atelier” when the site opens.', '/backdrop-t1.jpg'],
  ['footer', 'Footer sketch', 'The drawing at the bottom of the home page and the About page.', '/footer-villa.jpg'],
  ['about-portrait', 'About page: portrait', 'Your photo in the “people” section. Tall (4:5) pictures fit best.', '/about/kavya.webp'],
  ['about-sketch', 'About page: room sketch', 'The picture at the top of the About page. The moving sunlight is drawn to fit the windows of the current sketch, so a different picture may need the light adjusted.', '/about/room-sketch.webp'],
  ['process-1', 'Process: Initial Consultation', 'The picture on the card for this stage, above its text. Until you add one, the card shows an image placeholder.', ''],
  ['process-2', 'Process: Site Visit', '', ''], ['process-3', 'Process: Concept Development', '', ''], ['process-4', 'Process: Execution & Site Supervision', '', ''], ['process-5', 'Process: Final Styling & Handover', '', ''],
];
function picCard([k, name, hint, def]) {
  const url = S.pics[k] || def, mk = k + '-m', mUrl = S.pics[mk];
  return `<div class="pc"><div class="pc__img" style="${bg(url)}">${url ? '' : 'No picture yet'}</div>
    <div class="pc__b"><b>${esc(name)}</b>${hint ? `<span>${esc(hint)}</span><br>` : ''}<span class="chip ${S.pics[k] ? 'chip--contacted' : ''}">Laptop: ${S.pics[k] ? 'your picture' : def ? 'original picture' : 'empty'}</span>
    <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><label class="btn btn--sage" style="cursor:pointer">${url ? 'Replace' : 'Add picture'}<input type="file" hidden accept="image/*" data-act="pic-add" data-slot="${k}"></label>
    ${S.pics[k] ? `<button type="button" class="btn btn--ghost" data-act="pic-reset" data-slot="${k}">${def ? 'Use original' : 'Remove'}</button>` : ''}</div>
    <div class="pc__m"><div class="pc__mimg" style="${bg(mUrl)}">${mUrl ? '' : '📱'}</div><div><span class="chip ${mUrl ? 'chip--contacted' : ''}">Phone: ${mUrl ? 'its own picture' : 'same as laptop'}</span>
      <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><label class="btn btn--sage" style="cursor:pointer">${mUrl ? 'Replace' : 'Add phone picture'}<input type="file" hidden accept="image/*" data-act="pic-add" data-slot="${mk}"></label>
      ${mUrl ? `<button type="button" class="btn btn--ghost" data-act="pic-reset" data-slot="${mk}">Use laptop picture</button>` : ''}</div></div></div></div></div>`;
}
function picturesView() {
  return shell(`<div class="head"><div><h1>Site pictures</h1><p>Change any picture on the website. Each one has a laptop picture and an optional phone picture, since the two screens are different shapes. It goes live a moment after you pick it. Services, projects and reviews have their own sections.</p></div></div>
    <div class="cards">${SLOTS.map(picCard).join('')}</div>`, 'pictures');
}
function servicesView() {
  return shell(`<div class="head"><div><h1>Services</h1><p>The four service cards on the home page. The names and text stay the same; here you only change the pictures.</p></div></div>
    <div class="cards">${SERVICE_SLOTS.map(picCard).join('')}</div>`, 'services');
}

const deviceName = (ua) => { ua = String(ua || ''); const os = /iphone/i.test(ua) ? 'iPhone' : /ipad/i.test(ua) ? 'iPad' : /android/i.test(ua) ? 'Android phone' : /windows/i.test(ua) ? 'Windows laptop' : /mac os/i.test(ua) ? 'Mac' : 'Device'; const b = /edg\//i.test(ua) ? 'Edge' : /firefox/i.test(ua) ? 'Firefox' : /chrome|crios/i.test(ua) ? 'Chrome' : /safari/i.test(ua) ? 'Safari' : ''; return os + (b ? ', ' + b : ''); };
function settingsView() {
  const ios = /iphone|ipad/i.test(navigator.userAgent), standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const supported = 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;
  const perm = 'Notification' in window ? Notification.permission : 'denied';
  return shell(`<div class="head"><div><h1>Settings</h1></div></div><section class="panel" style="max-width:760px">
    <div class="setrow"><div><b>Notifications on this device</b><p>${S.pushOn ? 'On. You will get a pop-up when someone sends an enquiry, or taps WhatsApp (that one is only a “you might have” alert), even when the dashboard is closed.' : 'Get a pop-up on this phone or laptop whenever someone sends an enquiry or taps WhatsApp. Turn it on once on each device you use.'}</p>
      ${ios && !standalone ? '<p><b>On iPhone:</b> first tap Share, then Add to Home Screen, and open the dashboard from that icon. Then come back here.</p>' : ''}${!supported ? '<p class="err">This browser can’t show notifications.</p>' : ''}${perm === 'denied' && supported ? '<p class="err">Notifications are blocked. Allow them in the browser’s site settings, then try again.</p>' : ''}</div>
      ${supported ? (S.pushOn ? '<button class="btn btn--ghost" data-act="push-off">Turn off</button><button class="btn btn--sage" data-act="push-test">Send a test</button>' : '<button class="btn" data-act="push-on">Turn on</button>') : ''}</div>
    ${S.devices.length ? `<div class="setrow" style="display:block"><b>Devices that get notifications</b><p>Remove a device you no longer use, or do not know. It stops getting enquiries at once.</p><ul class="act">${S.devices.map((d) => `<li style="align-items:center"><b>${esc(deviceName(d.label))}</b> <small>${d.endpoint === S.endpoint ? 'this device' : 'added ' + when(d.created_at)}</small><button class="btn btn--ghost" style="margin-left:auto" data-act="push-remove" data-id="${esc(d.id)}">Remove</button></li>`).join('')}</ul></div>` : ''}
    <div class="setrow"><div><b>Website content</b><p>Projects and reviews reach the website automatically a moment after you save. If a save ever says the website was not updated, tap this to send it again.</p></div>${DEMO ? '' : '<button class="btn btn--sage" data-act="publish-site">Update website now</button>'}</div>
    <div class="setrow"><div><b>Install as an app</b><p>On a phone: browser menu → Add to Home Screen. On a laptop (Chrome or Edge): the install icon in the address bar. It then opens like an app.</p></div></div>
    <div class="setrow" style="display:block"><b>Recent activity</b><p>Every change made here is recorded and cannot be edited or deleted.</p><ul class="act">${S.audit.map((a) => `<li><span>${esc(a.action === 'INSERT' ? 'Added' : a.action === 'DELETE' ? 'Deleted' : 'Changed')} ${esc({ push_subscriptions: 'notification device', site_images: 'site picture' }[a.table_name] || a.table_name.replace(/s$/, ''))}</span> <b>${esc(a.table_name === 'push_subscriptions' ? deviceName(a.detail && a.detail.title) : (a.detail && a.detail.title) || '')}</b> <small>${when(a.at)}</small></li>`).join('') || '<li><small>Nothing yet.</small></li>'}</ul></div>
    ${DEMO ? '<div class="setrow"><div><b>Demo mode</b><p>The dashboard is not connected to a database yet, so you are seeing sample data. Nothing you do here is saved. See SETUP-DASHBOARD.md to connect it.</p></div></div>' : `<div class="setrow"><div><b>Signed in</b><p>${esc(S.user || '')}</p></div><button class="btn btn--ghost" data-act="signout">Sign out</button></div>`}
  </section>`, 'settings');
}

/* ================= router ================= */
function render() {
  try { draw(); }
  catch (x) {   // never leave a click doing nothing: say what went wrong
    console.error(x);
    $('#app').innerHTML = shell('<div class="empty"><b>This page could not open</b>Reload the page. If it happens again, update your browser, then send this message: ' + esc((x && x.message) || x) + '</div>', S.route[0]);
  }
}
function draw() {
  const [a, b] = S.route; let h;
  if (a === 'services') h = servicesView();
  else if (a === 'projects') h = b ? projectForm(b) : projectsView();
  else if (a === 'reviews') h = b ? reviewForm(b) : reviewsView();
  else if (a === 'pictures') h = picturesView();
  else if (a === 'settings') h = settingsView();
  else h = enquiriesView(a === 'enquiries' ? b : undefined);
  const keep = document.activeElement && document.activeElement.matches('[data-act="notes"]');
  if (keep) return; // never re-render while she is typing a note
  $('#app').innerHTML = h;
  const n = unread() + dueCount(); document.title = (n ? `(${n}) ` : '') + 'Kavya Atelier · Dashboard';
  if (navigator.setAppBadge) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
  bindForms();
}
/* Background news (a new enquiry, coming back to the tab) must not rebuild a page where she is typing or choosing pictures:
   on a phone the photo picker hides the page, and rebuilding it on return threw the chosen pictures away. */
function softRender() {
  const [a, b] = S.route;
  if (!(a === 'pictures' || a === 'services' || ((a === 'projects' || a === 'reviews') && b))) { render(); return; }
  const n = unread() + dueCount(); document.title = (n ? `(${n}) ` : '') + 'Kavya Atelier · Dashboard';
  document.querySelectorAll('.badge[data-n]').forEach((x) => { x.dataset.n = n; x.textContent = n || ''; });
}
addEventListener('beforeunload', (e) => { if (siteBusy || Object.values(S.drafts).some((d) => uploading(d))) e.preventDefault(); });
function route() { if (!DEMO && !S.user) return; S.route = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean); S.draft = S.drafts[S.route.slice(0, 2).join('/')] || null; window.scrollTo(0, 0); render(); freshen(); }
/* Projects and reviews can be changed from another laptop or phone, so ask for the newest list each time one is opened. */
const gone = new Set();
async function freshen() {
  const [t, id] = S.route; if (DEMO || !(t === 'projects' || t === 'reviews') || (id && (id === 'new' || S[t].some((x) => x.id === id)))) return;
  try { const l = (await api.list(t)).filter((x) => !gone.has(x.id)); S[t] = l; if (S.route[0] === t && S.route[1] === id && !S.draft) render(); } catch (x) { console.error(x); }
}
/* unsaved edits stay while she visits another page; Save, Cancel, Delete or Discard clears them */
const dropDraft = (k) => { delete S.drafts[k]; };
document.addEventListener('click', (e) => { const d = e.target.closest('[data-discard]'); if (d) dropDraft(S.route.slice(0, 2).join('/')); });

function bindForms() {
  const pf = $('#pf'), rf = $('#rf'); const form = pf || rf; if (!form) return;
  if (pf) { baSync(); pf.addEventListener('change', (e) => { if (e.target.closest('#baplace')) { baMark('gallery'); baMark('galleryMobile'); } }); }
  form.addEventListener('input', (e) => { const f = e.target.dataset.f; if (!f || e.target.type === 'file' || e.target.dataset.act) return; /* controls with an action (like the position box) are not text fields */ S.draft._dirty = true; const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value; (e.target.dataset.root ? S.draft : S.draft.data)[f] = v; });
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); const d = S.draft, D = d.data, err = $('#perr'); err.textContent = '';
    if (pf) {
      if (!d.title.trim()) { err.textContent = 'Please add the project name. Everything else is optional.'; return; }
    } else if (!d.name.trim() || !d.quote.trim()) { err.textContent = 'Please add the client’s name and the review.'; return; }
    const btn = form.querySelector('button[type=submit]'); btn.disabled = true; const label = btn.textContent;
    try {
      if (uploading(d)) { btn.textContent = 'Waiting for pictures…'; while (uploading(d)) await new Promise((r) => setTimeout(r, 150)); }   // never save without pictures that are still on their way
      btn.textContent = 'Saving…';
      if (pf) {
        const row = { title: d.title.trim(), slug: d.slug || freeSlug(d.title), published: !!d.published, sort_order: Number(d.sort_order) || 0, data: D };
        if (d._id !== 'new') row.id = d._id;
        let saved; try { saved = await api.save('projects', row); }
        catch (x) { if (x.code !== '23505' || row.id) throw x; row.slug = row.slug.slice(0, 70) + '-' + Date.now().toString(36); saved = await api.save('projects', row); }   // same name already added on another device
        upsertLocal('projects', saved);
      } else {
        const row = { name: d.name.trim(), role: d.role, quote: d.quote.trim(), photo: d.photo || (d.data && d.data.photo) || '', project: d.project, published: !!d.published, sort_order: Number(d.sort_order) || 0 };
        if (d._id !== 'new') row.id = d._id; const saved = await api.save('reviews', row); upsertLocal('reviews', saved);
      }
      toast('Saved', DEMO ? 'Demo mode: not stored anywhere.' : d.published && !S.siteErr ? 'The website is updated.' : 'It is now saved.'); dropDraft(d._t + '/' + d._id); if (S.draft === d) location.hash = '#/' + (pf ? 'projects' : 'reviews');
    } catch (x) { console.error(x); err.textContent = 'Could not save: ' + (x.message || x); btn.disabled = false; btn.textContent = label; }
  });
}
const upsertLocal = (t, row) => { const l = S[t], i = l.findIndex((x) => x.id === row.id); if (i >= 0) l[i] = row; else l.push(row); l.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)); };

/* ================= actions (click / change) ================= */
// Optimistic update: change the screen first, then ask the server. If the server says no, put everything back and say so.
async function optimistic(list, id, change, save) {
  const i = S[list].findIndex((x) => x.id === id), before = clone(S[list][i]);
  change(S[list][i]); render();
  try { await save(S[list][i]); } catch (err) { S[list][i] = before; render(); throw err; }
}
document.addEventListener('click', async (ev) => {
  const el = ev.target.closest('[data-act]'); if (!el || el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') return;
  const act = el.dataset.act, id = el.dataset.id;
  try {
    if (act === 'filter') { S.filter = el.dataset.v; render(); }
    else if (act === 'publish-site') { el.disabled = true; const ok = await refreshSite(); el.disabled = false; toast(ok ? 'Website updated' : 'Could not update the website', ok ? 'Visitors see the latest projects and reviews within a minute.' : (S.siteErr || ''), '', !ok); }
    else if (act === 'status') {
      const v = el.dataset.v;
      await optimistic('enquiries', id, (e) => {
        e.status = v;
        if (v === 'contacted' && !e.follow_up_at) startPlan(e);                     // contacted: first reminder in 3 days, plan runs a month
        else if (v === 'followup') { if (!e.follow_up_at) startPlan(e, 0); }        // marked for follow-up: due now
        else if (v === 'closed' || v === 'new') e.follow_up_at = null;              // done (or reset): no more reminders
      }, (e) => api.save('enquiries', { id, status: e.status, ...planFields(e) }));
    }
    else if (act === 'followed-up') {
      await optimistic('enquiries', id, (e) => {
        e.follow_ups_done = (e.follow_ups_done || 0) + 1; e.status = 'contacted';
        const next = Date.now() + GAP * DAY;
        e.follow_up_at = next <= new Date(e.follow_up_until).getTime() + DAY ? new Date(next).toISOString() : null;   // stop after the month
      }, (e) => api.save('enquiries', { id, status: e.status, ...planFields(e) }));
    }
    else if (act === 'stop-plan') { await optimistic('enquiries', id, (e) => { e.follow_up_at = null; }, (e) => api.save('enquiries', { id, ...planFields(e) })); }
    else if (act === 'del-enq') { if (confirm('Delete this enquiry for good? This cannot be undone.')) { const keep = S.enquiries; S.enquiries = keep.filter((x) => x.id !== id); location.hash = '#/enquiries'; try { await api.del('enquiries', id); } catch (err) { S.enquiries = keep; render(); throw err; } } }
    else if (act === 'del-proj') { if (confirm('Delete this project for good? Its page and its uploaded pictures will be removed. This cannot be undone.')) { const keep = S.projects, pid = S.draft._id, row = keep.find((x) => x.id === pid); gone.add(pid); S.projects = keep.filter((x) => x.id !== pid); dropDraft('projects/' + pid); location.hash = '#/projects'; try { await api.del('projects', pid, row); } catch (err) { gone.delete(pid); S.projects = keep; render(); throw err; } } }
    else if (act === 'drop-draft') { dropDraft(el.dataset.k); render(); }
    else if (act === 'del-rev') { if (confirm('Delete this review for good? Its uploaded photo is removed too. This cannot be undone.')) { const keep = S.reviews, rid = S.draft._id, row = keep.find((x) => x.id === rid); gone.add(rid); S.reviews = keep.filter((x) => x.id !== rid); dropDraft('reviews/' + rid); location.hash = '#/reviews'; try { await api.del('reviews', rid, row); } catch (err) { gone.delete(rid); S.reviews = keep; render(); throw err; } } }
    else if (act === 'm-del') { const f = el.dataset.f, D = S.draft.data, tgt = S.draft.data; if (Array.isArray(D[f])) D[f].splice(+el.dataset.i, 1); else { D[f] = ''; if (S.draft.photo !== undefined) S.draft.photo = ''; } refreshMedia(f); }
    else if (act === 'm-mv') { const f = el.dataset.f, a = S.draft.data[f], i = +el.dataset.i, j = i + +el.dataset.d; [a[i], a[j]] = [a[j], a[i]]; refreshMedia(f); }
    else if (act === 'img-edit') {
      const f = el.dataset.f, i = +el.dataset.i, d = S.draft, D = d.data, item = isLay(f) ? D[f][i] : null;
      const cur = isLay(f) ? D[f][i].src : i >= 0 ? D[f][i] : D[f];
      const file = await editImage(cur); if (!file) return;
      toast('Saving picture…'); let url; upStart(d, f); try { url = await api.upload(file); } finally { upEnd(d, f); }
      if (item) item.src = url; else if (i >= 0) { const k = D[f].indexOf(cur); if (k >= 0) D[f][k] = url; } else { D[f] = url; if (d.photo !== undefined) d.photo = url; }
      d._dirty = true; if (S.draft === d) refreshMedia(f); toast('Picture updated');
    }
    else if (act === 'pic-reset') {
      const slot = el.dataset.slot, keep = S.pics[slot]; delete S.pics[slot]; render();
      try { if (!DEMO) { const { error } = await sb.from('site_images').delete().eq('slot', slot); if (error) throw error; refreshSite(); } toast('Original picture restored'); }
      catch (err) { S.pics[slot] = keep; render(); throw err; }
    }
    else if (act === 'm-size') { const f = el.dataset.f || 'gallery'; S.draft.data[f][+el.dataset.i].size = el.dataset.v; refreshMedia(f); }
    else if (act === 'm-copy') { const D = S.draft.data; if (!D.galleryMobile.length || confirm('Replace the phone pictures with a copy of the laptop ones?')) { D.galleryMobile = clone(D.gallery); refreshMedia('galleryMobile'); } }
    else if (act === 'push-on') await enablePush();
    else if (act === 'push-off') await disablePush();
    else if (act === 'push-test') { const r = await navigator.serviceWorker.ready; r.showNotification('Test notification', { body: 'This is how new enquiries will look.', icon: '/dashboard/icon-192.png', data: { url: '/dashboard/#/enquiries' } }); }
    else if (act === 'push-remove') {
      const d = S.devices.find((x) => x.id === id); if (!d) return;
      if (d.endpoint === S.endpoint) { await disablePush(); return; }
      const { error } = await sb.from('push_subscriptions').delete().eq('id', id); if (error) throw error; await loadDevices(); render(); toast('Device removed', 'It no longer gets notifications.');
    }
    else if (act === 'signout') {
      el.disabled = true;   // signing out yourself also stops the pop-ups on this device (the automatic sign-out does not)
      if (S.pushOn) await Promise.race([dropPush().catch((x) => console.error(x)), new Promise((r) => setTimeout(r, 4000))]);
      S.drafts = {}; S.draft = null; await leave();
    }
  } catch (x) { console.error(x); toast('Something went wrong', x.message || String(x), '', true); }
});
document.addEventListener('change', async (ev) => {
  const el = ev.target;
  if (el.dataset.act === 'm-pos') {   // choose a number to move the picture to that place
    const f = el.dataset.f || 'gallery', g = S.draft.data[f], from = +el.dataset.i, to = +el.value; const [it] = g.splice(from, 1); g.splice(to, 0, it); refreshMedia(f); return;
  }
  if (el.dataset.act === 'pic-add') {
    const slot = el.dataset.slot, file = el.files[0]; if (!file) return;
    if (file.size > 50 * 1024 * 1024) { toast('File too big', file.name + ' is over 50 MB.', '', true); return; }
    const btn = el.closest('label'); btn.firstChild.textContent = 'Uploading…';
    try {
      const url = await api.upload(file);
      if (!DEMO) { const { error } = await sb.from('site_images').upsert({ slot, url, updated_at: new Date().toISOString() }); if (error) throw error; refreshSite(); }
      S.pics[slot] = url; toast('Picture saved', 'The website updates in a moment.');
    } catch (x) { console.error(x); toast('Could not save the picture', /site_images/.test(x.message || '') ? 'The pictures table has not been created yet.' : (x.message || String(x)), '', true); }
    render(); return;
  }
  if (el.dataset.act === 'm-add') {
    const f = el.dataset.f, multi = el.dataset.multi === '1', files = [...el.files]; if (!files.length) return;
    const d = S.draft; if (!d) return;                                        // the form these pictures belong to, even if she opens another page meanwhile
    upStart(d, f); const ad = el.closest('.add, .lt--add'); ad.classList.add('busy'); ad.firstChild.textContent = 'Uploading…';
    try {
      for (const file of files) {
        if (file.size > 50 * 1024 * 1024) { toast('File too big', file.name + ' is over 50 MB.', '', true); continue; }
        let url; try { url = await api.upload(file); } catch (x) { console.error(x); toast('Skipped one file', x.message || String(x), '', true); continue; }   // one bad file does not stop the others
        const D = d.data;
        if (isLay(f)) (D[f] ||= []).push({ src: url, size: 'full' }); else if (multi) (D[f] ||= []).push(url); else { D[f] = url; if (d.photo !== undefined) d.photo = url; }
      }
    } catch (x) { console.error(x); toast('Upload failed', x.message || String(x), '', true); }
    upEnd(d, f); d._dirty = true; if (S.draft === d) refreshMedia(f);
  }
});
document.addEventListener('focusout', async (ev) => {
  const el = ev.target; if (el.dataset && el.dataset.act === 'notes') {
    try { const e = S.enquiries.find((x) => x.id === el.dataset.id); if (e && (e.notes || '') !== el.value) { e.notes = el.value; await api.save('enquiries', { id: e.id, notes: el.value }); toast('Note saved'); } } catch (x) { toast('Could not save note', x.message, '', true); }
  }
});
function refreshMedia(f) {
  if (S.draft) S.draft._dirty = true;
  const old = $(`[data-media="${f}"]`); if (!old) return;
  const multi = !!old.querySelector('input[data-multi="1"]') || Array.isArray(S.draft.data[f]);
  const kind = old.querySelector('input[data-kind="video"]') || f === 'videos' ? 'video' : 'image';
  if (isLay(f)) { old.outerHTML = layoutBlock(f); baSync(); return; }
  const tmp = document.createElement('div'); tmp.innerHTML = mediaBlock(f, multi, kind); old.replaceWith(tmp.firstElementChild);
  if (f === 'beforeImage' || f === 'afterImage') baSync();
}

/* drag to reorder the gallery tiles (mouse and touch) */
document.addEventListener('pointerdown', (ev) => {
  const h = ev.target.closest('.lt__h'); if (!h) return; ev.preventDefault();
  const grid = h.closest('.lgrid'), tile = h.closest('.lt'); tile.classList.add('lt--drag'); try { h.setPointerCapture(ev.pointerId); } catch {}
  const move = (e) => {
    if (e.clientY < 90) scrollBy(0, -14); else if (e.clientY > innerHeight - 130) scrollBy(0, 14);
    const over = document.elementsFromPoint(e.clientX, e.clientY).find((n) => n.classList && n.classList.contains('lt') && n !== tile && !n.classList.contains('lt--add') && grid.contains(n));
    if (!over) return; const kids = [...grid.children];
    grid.insertBefore(tile, kids.indexOf(tile) < kids.indexOf(over) ? over.nextSibling : over);
  };
  const up = () => {
    document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
    tile.classList.remove('lt--drag');
    const f = grid.closest('[data-media]').dataset.media, order = [...grid.querySelectorAll('.lt[data-i]')].map((n) => +n.dataset.i), g = S.draft.data[f];
    S.draft.data[f] = order.map((i) => g[i]); refreshMedia(f);
  };
  // listen on the page, not the handle: moving the tile in the DOM drops pointer capture, which used to swallow pointerup
  document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
});

/* ================= notifications ================= */
const b64 = (s) => { const p = '='.repeat((4 - (s.length % 4)) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map((c) => c.charCodeAt(0))); };
async function enablePush() {
  if (DEMO) { toast('Demo mode', 'Connect the database first, then notifications can be turned on.'); return; }
  if (!C.vapidPublicKey) { toast('Not set up yet', 'The notification key is missing in config.js.', '', true); return; }
  const perm = await Notification.requestPermission(); if (perm !== 'granted') { toast('Notifications are off', 'Allow them in the browser to get alerts.', '', true); render(); return; }
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(C.vapidPublicKey) });
  const { error } = await sb.from('push_subscriptions').upsert({ endpoint: sub.endpoint, subscription: sub.toJSON(), label: navigator.userAgent.slice(0, 120) }, { onConflict: 'endpoint' });
  if (error) throw error; S.pushOn = true; S.endpoint = sub.endpoint; toast('Notifications are on', 'You will be alerted on this device.'); await loadDevices(); render();
}
async function dropPush() {
  const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
  if (sub) { await sub.unsubscribe(); const { error } = await sb.from('push_subscriptions').delete().eq('endpoint', sub.endpoint); if (error) throw error; }
  S.pushOn = false; S.endpoint = '';
}
async function disablePush() { await dropPush(); await loadDevices(); render(); }
/* The devices saved in the database. If this one was removed from another device (or by a password change), show it as off here. */
async function loadDevices() {
  if (DEMO) return;
  try { const { data, error } = await sb.from('push_subscriptions').select('id,endpoint,label,created_at').order('created_at'); if (error) throw error; S.devices = data || []; if (S.pushOn && !S.devices.some((d) => d.endpoint === S.endpoint)) S.pushOn = false; } catch (x) { console.error(x); }
}
async function checkPush() { try { const r = await navigator.serviceWorker.ready, s = await r.pushManager.getSubscription(); S.pushOn = !!s && Notification.permission === 'granted'; S.endpoint = s ? s.endpoint : ''; } catch { S.pushOn = false; } }

function beep() { try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = 880; g.gain.setValueAtTime(.15, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + .5); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + .5); } catch {} }
function gotEnquiry(e) {
  if (S.enquiries.some((x) => x.id === e.id)) return; S.enquiries.unshift(e);
  const wa = e.source === 'whatsapp';
  toast(wa ? 'You might have a WhatsApp enquiry' : e.kind === 'vendor' ? 'New vendor enquiry' : 'New client enquiry', wa ? (e.project ? 'Someone tapped WhatsApp on ' + e.project + '. Check your WhatsApp.' : 'Someone tapped WhatsApp. Check your WhatsApp.') : [e.name, e.type || e.supply].filter(Boolean).join(' · '), '#/enquiries/' + e.id);
  beep(); softRender();
}

/* ================= boot ================= */
async function load() {
  [S.enquiries, S.projects, S.reviews] = await Promise.all([api.list('enquiries'), api.list('projects'), api.list('reviews')]);
  try { S.pics = Object.fromEntries(((DEMO ? demoDb.site_images : (await sb.from('site_images').select('slot,url')).data) || []).map((x) => [x.slot, x.url])); } catch { S.pics = {}; }
  try { S.audit = DEMO ? demoDb.audit_log : (await sb.from('audit_log').select('*').order('at', { ascending: false }).limit(25)).data || []; } catch { S.audit = []; }
  await loadDevices();
}
async function start() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/dashboard/sw.js', { scope: '/dashboard/' }).catch(() => {});
  await checkPush();
  window.addEventListener('hashchange', route);
  if (DEMO) { await load(); route(); setTimeout(() => gotEnquiry({ id: 'live1', created_at: new Date().toISOString(), source: 'form', kind: 'client', name: 'Demo: a new enquiry arrives', type: 'Home', location: 'Chennai', message: 'This is how a live enquiry will pop up.', status: 'new' }), 6000); return; }
  const m = await import('/dashboard/vendor/supabase.js');
  sb = m.createClient(C.supabaseUrl, C.supabaseAnonKey);
  let live = false, recovering = /type=recovery/.test(location.hash);
  // sign out after 60 minutes without use, and 12 hours after the password was typed, also when the dashboard was closed in between
  const IDLE = 60 * 60 * 1000, MAX = 12 * 60 * 60 * 1000; let born = Date.now(), last = Date.now();
  const signedInAt = (s) => { try { const t = Math.max(...JSON.parse(atob(s.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).amr.map((a) => a.timestamp)) * 1000; return t > 0 ? Math.min(t, Date.now()) : born; } catch { return born; } };   // written in the login itself by Supabase
  const expired = () => Date.now() - last > IDLE || Date.now() - born > MAX;
  const timeOut = async () => { live = false; await leave('You were signed out to keep the dashboard safe. Please sign in again.'); };
  const enter = async (session) => {
    if (recovering) return;
    if (!session) { live = false; loginView(); return; }
    born = signedInAt(session);
    if (Date.now() - born > MAX) { live = false; await leave('Please sign in again. For safety you are signed out 12 hours after signing in.'); return; }
    S.user = session.user.email; if (live) return; live = true; last = Date.now();
    try { await load(); } catch (x) { console.error(x); $('#app').innerHTML = '<main class="login"><div class="login__box"><b>Could not load the dashboard.</b><p class="err">' + esc(x.message || x) + '</p><p>Check that schema.sql was run in Supabase.</p></div></main>'; return; }
    route();
    sb.channel('enq').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'enquiries' }, (p) => gotEnquiry(p.new)).subscribe();
  };
  document.addEventListener('visibilitychange', async () => { if (document.hidden || !live) return; if (expired()) { await timeOut(); return; } try { const l = await api.list('enquiries'); if (live) { S.enquiries = l; softRender(); } } catch {} });
  ['pointerdown', 'keydown', 'touchstart', 'scroll'].forEach((t) => addEventListener(t, () => { last = Date.now(); }, { passive: true, capture: true }));
  setInterval(() => { if (live && expired()) timeOut(); }, 30000);
  sb.auth.onAuthStateChange((ev, s) => { if (ev === 'PASSWORD_RECOVERY') { recovering = true; live = false; recoveryView(); return; } if (ev === 'SIGNED_OUT') { recovering = false; live = false; clearData(); loginView(); return; } enter(s); });
  enter((await sb.auth.getSession()).data.session);
}
start();
