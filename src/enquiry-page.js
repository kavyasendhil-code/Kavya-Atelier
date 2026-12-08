const form = document.getElementById('eqForm'), note = document.getElementById('eqNote');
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
    : !!checked('type') && emailOk(val('email')));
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
    : { 'form-name': 'enquiry', ...base, type: checked('type'), budget: checked('budget'), timeline: checked('timeline'), location: val('location'), area: val('area'), company: val('clientco') };
  sendBtn.disabled = true; note.textContent = 'Sending…';
  try {
    if (import.meta.env.DEV) { console.info('[dev] enquiry not saved (Netlify Forms only works on the live site):', fields); }
    else { const r = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(fields).toString() });
    if (!r.ok) throw new Error(r.status); }
    form.querySelectorAll('fieldset, .eq-send, .eq-mode').forEach((x) => { x.hidden = true; });
    note.classList.remove('err'); note.classList.add('ok');
    note.innerHTML = vendor
      ? '<b>Thank you!</b> We have your details and will get in touch when a project fits.'
      : '<b>Thank you!</b> We have your enquiry and will reply within one working day.';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (err) {
    note.classList.add('err'); note.textContent = 'Could not send just now. Please try again, or message us on WhatsApp.';
    sendBtn.disabled = false;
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
const emailOpt = document.getElementById('eqEmailOpt'), otherBox = form.querySelector('.eq-other');
const copy = {
  client: { t: 'Tell us about <em>your space.</em>', l: 'A few details help us come back with something useful. We reply within one working day.', m: 'Anything else? <small>optional</small>', p: 'Tell us about the space, the brief, style you like…' },
  vendor: { t: 'Let’s <em>work together.</em>', l: 'Supply furniture, lighting, materials or craft? Tell us what you do and we will get in touch when a project fits.', m: 'About your work <small>optional</small>', p: 'Your best products or projects, a website or Instagram link…' },
};
const showOther = () => { otherBox.hidden = !(mode === 'vendor' && checked('supply') === 'Other'); };
function setMode(m) {
  mode = m;
  form.querySelectorAll('.eq-mode button').forEach((b) => { const on = b.dataset.mode === m; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  form.querySelectorAll('[data-for]').forEach((f) => { f.hidden = f.dataset.for !== m; });
  title.innerHTML = copy[m].t; lead.textContent = copy[m].l; msgLbl.innerHTML = copy[m].m; msg.placeholder = copy[m].p;
  emailOpt.hidden = m !== 'vendor';
  form.querySelectorAll('.bad').forEach((x) => x.classList.remove('bad')); note.classList.remove('err');
  sendBtn.innerHTML = m === 'vendor' ? 'Send to Kavya Atelier &rarr;' : 'Send enquiry &rarr;';
  showOther(); sync();
}
form.querySelectorAll('.eq-mode button').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
form.addEventListener('change', () => { showOther(); sync(); });
if (location.hash === '#vendor') setMode('vendor'); else sync();
