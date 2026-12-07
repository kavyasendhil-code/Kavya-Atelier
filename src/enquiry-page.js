const WA = '916385159722', MAIL = 'kavya@kavyaatelier.com';
const form = document.getElementById('eqForm'), note = document.getElementById('eqNote');
let via = 'wa';
form.querySelectorAll('[data-via]').forEach((b) => b.addEventListener('click', () => { via = b.dataset.via; }));

const fieldOf = (el) => el.closest('.eq-field');
function check() {
  let ok = true;
  const set = (el, bad) => { fieldOf(el)?.classList.toggle('bad', bad); if (bad) ok = false; };
  set(form.name, form.name.value.trim().length < 2);
  set(form.phone, form.phone.value.replace(/\D/g, '').length < 8);
  const typeBox = form.querySelector('[data-name="type"]');
  const noType = !form.querySelector('input[name="type"]:checked');
  typeBox.classList.toggle('bad', noType); if (noType) ok = false;
  return ok;
}
form.addEventListener('input', (e) => { if (e.target.closest('.eq-field.bad')) check(); });
form.addEventListener('change', () => form.querySelector('[data-name="type"]').classList.remove('bad'));

form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!check()) {
    note.classList.add('err'); note.textContent = 'Please fill the highlighted fields.';
    form.querySelector('.bad')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  note.classList.remove('err');
  const v = (n) => form[n].value.trim();
  const text = [
    'Hi Kavya Atelier! I would like to enquire about a project.',
    null,
    `Project: ${form.querySelector('input[name="type"]:checked').value}`,
    v('budget') && `Budget: ${v('budget')}`,
    null,
    `Name: ${v('name')}`,
    `Phone: ${v('phone')}`,
    v('msg') && `Notes: ${v('msg')}`,
  ].filter((l) => l === null || l).map((l) => l ?? '').join('\n');
  const url = via === 'wa'
    ? `https://wa.me/${WA}?text=${encodeURIComponent(text)}`
    : `mailto:${MAIL}?subject=${encodeURIComponent('Project enquiry — ' + v('name'))}&body=${encodeURIComponent(text)}`;
  note.textContent = via === 'wa' ? 'Opening WhatsApp… just press send.' : 'Opening your email app… just press send.';
  if (via === 'wa') window.open(url, '_blank', 'noopener'); else location.href = url;
});

// the main button stays grey until the required answers are in
const waBtn = form.querySelector('.eq-btn--wa');
const ready = () => form.name.value.trim().length > 1 && form.phone.value.replace(/\D/g, '').length >= 8 && !!form.querySelector('input[name="type"]:checked');
const sync = () => waBtn.classList.toggle('off', !ready());
form.addEventListener('input', sync); form.addEventListener('change', sync); sync();

// tapping the option that is already chosen un-chooses it (radios don't do this natively)
form.querySelectorAll('input[type="radio"]').forEach((r) => {
  let was = false;
  r.addEventListener('pointerdown', () => { was = r.checked; });
  r.addEventListener('keydown', (e) => { if (e.key === ' ') was = r.checked; });
  r.addEventListener('click', () => {
    if (was) { r.checked = false; was = false; form.dispatchEvent(new Event('change')); }
  });
});
