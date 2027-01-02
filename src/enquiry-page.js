import './mail-link.js';
import { sendLead, leadsOn, trackWhatsApp } from './lead.js';
const form = document.getElementById('eqForm'), note = document.getElementById('eqNote');
trackWhatsApp('Enquiry page');
let mode = 'client';
const el = (n) => form.elements[n];
const val = (n) => el(n).value.trim();
const checked = (n) => form.querySelector(`input[name="${n}"]:checked`)?.value || '';

const fieldOf = (e) => e.closest('.eq-field');
const emailOk = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
function check() {
  let ok = true;
  const set = (e, bad) => { fieldOf(e)?.classList.toggle('bad', bad); if (bad) ok = false; };
  set(el('name'), val('name').length < 2);
  set(el('phone'), el('phone').value.replace(/\D/g, '').length < 8);
  set(el('email'), mode === 'client' ? !emailOk(val('email')) : (val('email') !== '' && !emailOk(val('email'))));
  const key = mode === 'vendor' ? 'supply' : 'type';
  const noType = !checked(key);
  form.querySelector(`[data-name="${key}"]`).classList.toggle('bad', noType); if (noType) ok = false;
  if (mode === 'client' && checked('type') === 'Other') set(el('typeother'), val('typeother').length < 2);
  if (mode === 'vendor') {
    set(el('company'), val('company').length < 2);
    if (checked('supply') === 'Other') set(el('other'), val('other').length < 2);
  }
  return ok;
}
form.addEventListener('input', (e) => { if (e.target.closest('.eq-field.bad')) check(); });
form.addEventListener('change', () => form.querySelectorAll('.eq-chips.bad').forEach((c) => c.classList.remove('bad')));

// the main button stays grey until the required answers are in
const sendBtn = document.getElementById('eqSend');
const ready = () => val('name').length > 1 && el('phone').value.replace(/\D/g, '').length >= 8
  && (mode === 'vendor'
    ? val('company').length > 1 && !!checked('supply') && (checked('supply') !== 'Other' || val('other').length > 1) && (val('email') === '' || emailOk(val('email')))
    : !!checked('type') && (checked('type') !== 'Other' || val('typeother').length > 1) && emailOk(val('email')));
const sync = () => sendBtn.classList.toggle('off', !ready());
form.addEventListener('input', sync); form.addEventListener('change', sync);

// both forms are saved in the site's Netlify Forms (Netlify dashboard > Forms, downloadable as a spreadsheet)
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!check()) {
    note.classList.add('err'); note.textContent = 'Please fill the highlighted fields.';
    form.querySelector('.bad')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  note.classList.remove('err');
  const vendor = mode === 'vendor';
  const base = { 'bot-field': val('bot-field'), name: val('name'), phone: val('phone'), email: val('email'), msg: val('msg') };
  const fields = vendor
    ? { 'form-name': 'vendor', ...base, supply: checked('supply') === 'Other' ? 'Other: ' + val('other') : checked('supply'), company: val('company') }
    : { 'form-name': 'enquiry', ...base, type: checked('type') === 'Other' ? 'Other: ' + val('typeother') : checked('type'), budget: checked('budget'), timeline: checked('timeline'), location: val('location'), area: val('area'), company: val('clientco') };
  sendBtn.disabled = true; sendBtn.classList.add('is-sending'); note.textContent = 'Sending…';
  try {
    // saved in the dashboard (Supabase) and, as a backup, in Netlify Forms; it only counts as failed if both fail
    const lead = fields['bot-field'] ? Promise.resolve(true) : sendLead({
      source: 'form', kind: vendor ? 'vendor' : 'client', name: fields.name, phone: fields.phone, email: fields.email, message: fields.msg,
      type: fields.type, budget: fields.budget, timeline: fields.timeline, location: fields.location, area: fields.area,
      company: fields.company, supply: fields.supply, page: location.pathname });
    let netlifyOk = false;
    if (import.meta.env.DEV) { console.info('[dev] Netlify Forms only works on the live site:', fields); netlifyOk = !leadsOn; }
    else { try { netlifyOk = (await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(fields).toString() })).ok; } catch { netlifyOk = false; } }
    const inDashboard = await lead;
    if (!inDashboard && !netlifyOk) throw new Error('not saved');
    form.querySelectorAll('fieldset, .eq-send, .eq-mode').forEach((x) => { x.hidden = true; });
    note.classList.remove('err'); note.classList.add('ok');
    note.innerHTML = vendor
      ? '<b>Thank you!</b> We have your details and will get in touch when a project fits.'
      : '<b>Thank you!</b> We have your enquiry and will reply within one working day.';
    if (!inDashboard) note.insertAdjacentHTML('beforeend', ' If you do not hear from us by then, please <a href="https://wa.me/916385159722" target="_blank" rel="noopener noreferrer">message us on WhatsApp</a>.');   // only the backup copy was saved
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (err) {
    note.classList.add('err'); note.textContent = 'Could not send just now. Please try again, or message us on WhatsApp.';
    sendBtn.disabled = false; sendBtn.classList.remove('is-sending');
  }
});

// tapping the option that is already chosen un-chooses it (radios don't do this natively)
form.querySelectorAll('input[type="radio"]').forEach((r) => {
  let was = false;
  r.addEventListener('pointerdown', () => { was = r.checked; });
  r.addEventListener('keydown', (e) => { if (e.key === ' ') was = r.checked; });
  r.addEventListener('click', () => {
    if (was) { r.checked = false; was = false; form.dispatchEvent(new Event('change')); }
  });
});

// client / vendor switch
const title = document.getElementById('eqTitle'), lead = document.getElementById('eqLead');
const msgLbl = document.getElementById('eqMsgLbl'), msg = document.getElementById('eqMsg');
const emailOpt = document.getElementById('eqEmailOpt'), otherBox = form.querySelector('.eq-other:not(.eq-other--client)'), typeBox = form.querySelector('.eq-other--client');
const copy = {
  client: { t: 'Tell us about <em>your space.</em>', l: 'A few details help us come back with something useful. We reply within one working day.', m: 'Anything else? <small>optional</small>', p: 'Tell us about the space, the brief, style you like…' },
  vendor: { t: 'Let’s <em>work together.</em>', l: 'Supply furniture, lighting, materials or craft? Tell us what you do and we will get in touch when a project fits.', m: 'About your work <small>optional</small>', p: 'Your best products or projects, a website or Instagram link…' },
};
const showOther = () => {
  otherBox.hidden = !(mode === 'vendor' && checked('supply') === 'Other');
  const open = mode === 'client' && checked('type') === 'Other';
  if (open && typeBox.hidden) { typeBox.hidden = false; typeBox.classList.remove('eq-in'); void typeBox.offsetWidth; typeBox.classList.add('eq-in'); setTimeout(() => typeBox.querySelector('input').focus({ preventScroll: true }), 250); }
  else if (!open) typeBox.hidden = true;
};
// the dark pill behind the active toggle slides across (it stretches over both buttons mid-move, then settles on the new one)
const modeBar = form.querySelector('.eq-mode');
// venom style: the pill sits in a "goo" layer (SVG blur + threshold filter) with a few extra black blobs that
// shoot ahead and lag behind, so the dark mass stretches into tendrils between the two buttons and pulls itself together
const goo = document.createElement('span'); goo.className = 'eq-mode__goo';
const pill = document.createElement('span'); pill.className = 'eq-mode__pill';
const blobs = [0, 1, 2].map((i) => { const b = document.createElement('i'); b.className = 'eq-mode__blob'; b.style.setProperty('--i', i); return b; });
goo.append(pill, ...blobs); modeBar.prepend(goo);
const placeBlobs = (cx, spread) => blobs.forEach((b, i) => { b.style.left = (cx - 9 + spread * (i - 1)) + 'px'; });
let pillReady = false;
function movePill(animate) {
  const b = modeBar.querySelector('button.on'); if (!b) return;
  const to = { l: b.offsetLeft, w: b.offsetWidth };
  if (!animate || !pillReady || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    goo.classList.add('no-anim'); pill.style.left = to.l + 'px'; pill.style.width = to.w + 'px'; placeBlobs(to.l + to.w / 2, 0);
    void pill.offsetWidth; goo.classList.remove('no-anim'); pillReady = true; return;
  }
  const from = { l: pill.offsetLeft, w: pill.offsetWidth };
  const l = Math.min(from.l, to.l), r = Math.max(from.l + from.w, to.l + to.w);
  const dir = to.l > from.l ? 1 : -1;
  goo.classList.add('moving');
  pill.style.left = l + 'px'; pill.style.width = (r - l) + 'px';          // stretch over both
  placeBlobs(to.l + to.w / 2, dir * 14);                                  // blobs run ahead to the new button
  setTimeout(() => { pill.style.left = to.l + 'px'; pill.style.width = to.w + 'px'; placeBlobs(to.l + to.w / 2, 0); }, 230);   // then the mass pulls together
  setTimeout(() => goo.classList.remove('moving'), 800);
}
function setMode(m) {
  mode = m;
  form.querySelectorAll('.eq-mode button').forEach((b) => { const on = b.dataset.mode === m; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  form.querySelectorAll('[data-for]').forEach((f) => { f.hidden = f.dataset.for !== m; });
  title.innerHTML = copy[m].t; lead.textContent = copy[m].l; msgLbl.innerHTML = copy[m].m; msg.placeholder = copy[m].p;
  emailOpt.hidden = m !== 'vendor';
  form.querySelectorAll('.bad').forEach((x) => x.classList.remove('bad')); note.classList.remove('err');
  sendBtn.innerHTML = `<span class="eq-sw"><span class="eq-sw__a">${m === 'vendor' ? 'Send to Kavya Atelier' : 'Send enquiry'}</span><span class="eq-sw__b">&rarr;</span></span>`;
  movePill(true);
  // the newly shown questions rise in
  form.querySelectorAll('[data-for]:not([hidden])').forEach((f, i) => { f.classList.remove('eq-in'); void f.offsetWidth; f.style.setProperty('--d', i * 60 + 'ms'); f.classList.add('eq-in'); });
  showOther(); sync();
}
addEventListener('resize', () => movePill(false));
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => movePill(false));
form.querySelectorAll('.eq-mode button').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
form.addEventListener('change', () => { showOther(); sync(); });
if (location.hash === '#vendor') setMode('vendor'); else sync();
movePill(false);
