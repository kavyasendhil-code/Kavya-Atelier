import gsap from 'gsap';
import './reviews-rolls.css';
import { content } from './data.js';

/* Reviews as rolled architectural drawing sheets. Tap a roll and it unrolls into a drawing sheet holding the review
   (project photo, quote, name, title block). Pure CSS motion; this file only builds the markup and flips states. */

// Placeholder client reviews: swap the copy for real testimonials.
const sampleVolumes = [
  { key: 'r0', sheet: '01', roll: '/reviews/roll-one.webp', sheet_img: '/reviews/sheet-one.webp', photo: '/reviews/cover-one.jpg',
    title: 'The Hillside Retreat', client: 'Priya & Arjun M.', role: 'Homeowners', project: 'The Hillside Retreat', type: 'Residential · Landscape',
    quote: 'Every room opens to the hill. We stopped noticing the walls and started noticing the view, exactly as they promised.' },
  { key: 'r1', sheet: '02', roll: '/reviews/roll-three.webp', sheet_img: '/reviews/sheet-three.webp', photo: '/reviews/cover-three.jpg',
    title: 'Fashion Wonder', client: 'Anita & Rahul S.', role: 'Homeowners', project: 'Fashion Wonder', type: 'Residential · Architecture',
    quote: 'They listened before they drew a single line. Our home now moves with the day, and the courtyard is the one place we never want to leave.' },
  { key: 'r2', sheet: '03', roll: '/reviews/roll-one.webp', sheet_img: '/reviews/sheet-one.webp', photo: '/reviews/cover-one.jpg',
    title: 'The Terrace Home', client: 'Karthik R.', role: 'Homeowner', project: 'The Terrace Home', type: 'Residential · Interiors',
    quote: 'Deadlines held, details sharp. Handing over the keys felt like receiving a finished piece of furniture, not a building site.' },
  { key: 'r3', sheet: '04', roll: '/reviews/roll-two.webp', sheet_img: '/reviews/sheet-two.webp', photo: '/reviews/cover-two.jpg',
    title: 'Studio Residence', client: 'Meera K.', role: 'Homeowner', project: 'Studio Residence', type: 'Interiors · Furniture · Light',
    quote: 'Every material was chosen with intent. Guests notice the calm the moment they walk in.' },
  { key: 'r4', sheet: '05', roll: '/reviews/roll-three.webp', sheet_img: '/reviews/sheet-three.webp', photo: '/reviews/cover-three.jpg',
    title: 'The Garden Villa', client: 'Vikram & Sana D.', role: 'Homeowners', project: 'The Garden Villa', type: 'Villa · Landscape · Craft',
    quote: 'We asked for a villa that opens to the garden. The line between inside and out has quietly disappeared.' },
  { key: 'r5', sheet: '06', roll: '/reviews/roll-one.webp', sheet_img: '/reviews/sheet-one.webp', photo: '/reviews/cover-one.jpg',
    title: 'The Loft Studio', client: 'Deepa N.', role: 'Founder', project: 'The Loft Studio', type: 'Commercial · Interiors',
    quote: 'Our team walks in each morning and breathes out. The studio feels designed for the work we actually do.' },
  { key: 'r6', sheet: '07', roll: '/reviews/roll-three.webp', sheet_img: '/reviews/sheet-three.webp', photo: '/reviews/cover-three.jpg',
    title: 'The Courtyard Café', client: 'Suresh & Lakshmi P.', role: 'Owners', project: 'The Courtyard Café', type: 'Hospitality · Architecture',
    quote: 'Customers photograph the ceiling before they order. That tells you everything about the care in this space.' },
];

// Real reviews from the dashboard, shown on the rolled sheets (the roll artwork cycles through the three designs).
const ART = [['roll-one', 'sheet-one', 'cover-one'], ['roll-two', 'sheet-two', 'cover-two'], ['roll-three', 'sheet-three', 'cover-three']];
const shipped = Object.values(import.meta.glob('/content/reviews.json', { eager: true, import: 'default' }))[0];   // written at build time from the real published reviews
const rows = content ? content.reviews : (Array.isArray(shipped) ? shipped : null);
const volumes = rows && rows.length ? rows.map((r, i) => {
  const [roll, sheet, cover] = ART[i % ART.length];
  return { key: 'r' + i, sheet: String(i + 1).padStart(2, '0'), roll: `/reviews/${roll}.webp`, sheet_img: `/reviews/${sheet}.webp`,
    photo: r.photo || `/reviews/${cover}.jpg`, title: r.project || r.name, client: r.name, role: r.role || '', project: r.project || '', type: '', quote: r.quote };
}) : sampleVolumes;

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

function markup() {
  const rolls = volumes.map((v, i) => `
    <button class="rl-item" type="button" data-key="${v.key}" style="--o:${i - (volumes.length - 1) / 2}" aria-label="Unroll review: ${esc(v.title)}">
      <span class="rl-roll" aria-hidden="true"><img class="rl-img-l" src="${v.roll}" alt="" loading="lazy" /><img class="rl-img-d" src="${v.roll.replace('.webp', '-dark.webp')}" alt="" loading="lazy" /></span>
    </button>`).join('');

  return `
    <h2 class="rl-title">Reviews</h2>
    <div class="rl-row" role="group" aria-label="Customer reviews">${rolls}</div>

    <div class="rl-overlay" id="rlOverlay" aria-hidden="true" inert>
      <div class="rl-veil"></div>
      <button class="rl-close" id="rlClose" type="button" aria-label="Close review" tabindex="-1">&times;</button>
      <div class="rl-stage" role="dialog" aria-modal="true" aria-label="Client review">
        <div class="rl-rod rl-rod--l" aria-hidden="true"></div>
        <div class="rl-clip">
          <div class="rl-sheet" data-lenis-prevent>
            <div class="rl-sheet-in" id="rlSheetIn">
              <div class="rl-top"><span>Client reviews</span><span id="rlSheetNo">7 reviews</span></div>
              <div class="rl-marq" id="rlMarq"><div class="rl-track" id="rlTrack"></div></div>
              <div class="rl-bottom">
                <span class="rl-nav"><button type="button" class="rl-arrow" id="rlPrev" aria-label="Previous review">&#8592;</button><button type="button" class="rl-arrow" id="rlNext" aria-label="Next review">&#8594;</button></span>
                <span class="rl-links"><a class="rl-pill" href="#work">View our projects</a><a class="rl-pill rl-pill--dark" href="#enquiry">Share your feedback</a></span>
              </div>
            </div>
          </div>
        </div>
        <div class="rl-rod rl-rod--r" aria-hidden="true"></div>
      </div>
    </div>`;
}

export function initReviews({ lenis } = {}) {
  const root = document.getElementById('reviews');
  if (!root) return;
  if (!volumes.length) { root.hidden = true; return; }   // no published reviews yet: no empty section
  root.className = 'rl';
  root.setAttribute('aria-label', 'Client reviews');
  root.innerHTML = markup();

  const $ = (s) => root.querySelector(s);
  const items = [...root.querySelectorAll('.rl-item')];
  const overlay = $('#rlOverlay'), closeBtn = $('#rlClose');
  const byKey = Object.fromEntries(volumes.map((v) => [v.key, v]));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const T = () => (reduced.matches ? 0 : 1250);
  let current = null, hideTimer = 0;

  // intro (same as the old books): rolls rise from the bottom edge, tilting upright, centre one first
  const rolls = items.map((it) => it.querySelector('.rl-roll'));
  if (reduced.matches) root.classList.add('rl-in');
  else {
    gsap.set(rolls, { '--rise': '90svh', '--rise-r': (i) => (i - (volumes.length - 1) / 2) * 5 + 'deg' });
    new IntersectionObserver(([e], io) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      root.classList.add('rl-in');
      gsap.to(rolls, { '--rise': '0svh', '--rise-r': '0deg', duration: 1.6, ease: 'power3.out', stagger: { each: 0.18, from: 'center' } });
    }, { threshold: 0.25 }).observe(root);
  }

  function open(item) {
    if (overlay.dataset.open === 'true') return;
    const v = byKey[item.dataset.key];
    if (!v) return;
    current = item;
    const start = volumes.indexOf(v);
    flip = matchMedia('(pointer: coarse)').matches;   // phones: the next review comes in from the left, so a swipe to the right brings the next one
    held = sliding = false;
    const order = volumes.map((_, p) => volumes[(start + (flip ? volumes.length - p : p)) % volumes.length]);
    const card = (r) => `<article class="rl-card"><figure><img src="${esc(r.photo)}" alt="" loading="lazy" decoding="async" /></figure>
      <p class="rl-kicker">${esc(r.project)}</p>
      <blockquote>${esc(r.quote)}</blockquote>
      <p class="rl-name">${esc(r.client)}</p><p class="rl-role">${[r.role, r.type].filter(Boolean).map(esc).join(' · ')}</p></article>`;
    const html = order.map(card).join('');
    $('#rlTrack').innerHTML = html + html;   // doubled so the loop is seamless
    // one review fills the whole sheet, holds, then the next slides in; the doubled track makes the loop endless
    const n = volumes.length, hold = 100 / n, move = hold * 0.2, at = (k) => (-(flip ? n - k : k) * 50 / n).toFixed(4);
    let kf = '';
    for (let k = 0; k < n; k++) kf += `${(k * hold).toFixed(3)}%,${(k * hold + hold - move).toFixed(3)}%{transform:translateX(${at(k)}%)}`;
    kf += `100%{transform:translateX(${at(n)}%)}`;
    let st = document.getElementById('rlKf');
    if (!st) { st = document.createElement('style'); st.id = 'rlKf'; document.head.appendChild(st); }
    st.textContent = `@keyframes rlStep{${kf}}`;
    $('#rlTrack').style.setProperty('--dur', n * 4.2 + 's');
    const tr = $('#rlTrack'); tr.style.translate = ''; tr.style.animation = 'none'; void tr.offsetWidth; tr.style.animation = '';   // restart from the clicked review
    $('#rlSheetNo').textContent = `${volumes.length} reviews`;
    $('#rlSheetIn').style.setProperty('--drawing', `url(${v.sheet_img})`);
    clearTimeout(hideTimer);
    overlay.setAttribute('aria-hidden', 'false');
    overlay.inert = false;
    closeBtn.tabIndex = 0;
    lenis?.stop();
    overlay.dataset.show = 'true';
    // two frames so the closed state paints first, then the roll runs
    requestAnimationFrame(() => requestAnimationFrame(() => { overlay.dataset.open = 'true'; }));
    setTimeout(() => closeBtn.focus({ preventScroll: true }), T() ? 500 : 0);
  }

  // The reviews move on by themselves. A mouse on a review, or a finger on it, holds it still; a swipe or an arrow moves one review over.
  let flip = false, held = false, sliding = false;
  const anim = () => $('#rlTrack').getAnimations()[0], marq = $('#rlMarq');
  const hold = () => { held = true; if (!sliding) anim()?.pause(); };
  const release = () => { if (!held) return; held = false; if (!sliding) anim()?.play(); };
  // where the track is now: x in px, the width of one review, and the review (counted from the left) that is showing
  const where = () => { const tr = $('#rlTrack'), w = tr.offsetWidth / (volumes.length * 2), x = new DOMMatrix(getComputedStyle(tr).transform).m41; return { x, w, p: Math.round(-x / w) }; };
  // slide from x to review p, then hand the auto-scroll back at the matching moment of its loop, with the full reading time
  function slideTo(x, p, w) {
    const tr = $('#rlTrack'), a = anim(), n = volumes.length;
    if (!a) return;
    if (p < 0) { p += n; x -= n * w; }   // the reviews are there twice: same picture, with room to the left
    sliding = true; a.pause();
    const slide = tr.animate([{ transform: `translateX(${x}px)` }, { transform: `translateX(${-p * w}px)` }], { duration: reduced.matches ? 1 : 520, easing: 'cubic-bezier(.22,.8,.3,1)', fill: 'forwards' });
    tr.style.translate = '';
    slide.onfinish = () => {
      a.currentTime = ((flip ? n - p : p) + n) % n * (a.effect.getComputedTiming().duration / n);
      slide.cancel(); sliding = false; if (!held) a.play();
    };
  }
  function step(dir) {
    if (sliding || volumes.length < 2 || !anim()) return;
    const { x, w, p } = where();
    slideTo(x, p + (flip ? -dir : dir), w);
  }

  marq.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !held) hold(); });
  marq.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') release(); });
  let drag = null;
  marq.addEventListener('touchstart', (e) => {
    if (e.touches.length > 1) return;
    hold();
    if (sliding || volumes.length < 2) return;
    const t = e.touches[0], o = where(), shift = o.p === 0 ? -volumes.length * o.w : 0;
    drag = { ...o, shift, sx: t.clientX, sy: t.clientY, dx: 0, on: false, v: 0, lx: t.clientX, lt: e.timeStamp };
  }, { passive: true });
  marq.addEventListener('touchmove', (e) => {
    if (!drag) return;
    const t = e.touches[0], dx = t.clientX - drag.sx;
    if (!drag.on) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(t.clientY - drag.sy)) return; drag.on = true; }
    if (e.timeStamp > drag.lt) { drag.v = (t.clientX - drag.lx) / (e.timeStamp - drag.lt); drag.lx = t.clientX; drag.lt = e.timeStamp; }
    drag.dx = Math.max(-drag.w, Math.min(drag.w, dx));
    $('#rlTrack').style.translate = drag.shift + drag.dx + 'px';   // the review follows the finger
  }, { passive: true });
  const lift = (e) => {
    if (e.touches.length) return;
    const d = drag; drag = null;
    if (d) {
      const far = Math.abs(d.dx) > d.w * 0.18 || (Math.abs(d.v) > 0.35 && Math.sign(d.v) === Math.sign(d.dx) && e.timeStamp - d.lt < 80);
      const p = d.p + (d.shift ? volumes.length : 0) - (d.on && far && e.type === 'touchend' ? Math.sign(d.dx) : 0);
      const x = d.x + d.shift + d.dx;
      held = false;
      if (d.on || Math.abs(x + p * d.w) > 1) { slideTo(x, p, d.w); return; }
      held = true;
    }
    release();
  };
  marq.addEventListener('touchend', lift); marq.addEventListener('touchcancel', lift);
  $('#rlPrev').addEventListener('click', () => step(-1));
  $('#rlNext').addEventListener('click', () => step(1));

  function close() {
    if (overlay.dataset.open !== 'true') return;
    overlay.dataset.open = 'false';
    closeBtn.tabIndex = -1;
    hideTimer = setTimeout(() => {
      overlay.dataset.show = 'false';
      overlay.setAttribute('aria-hidden', 'true');
      overlay.inert = true;
      lenis?.start();
      current?.focus({ preventScroll: true });
      current = null;
    }, T() + 80);
  }

  items.forEach((it) => it.addEventListener('click', () => open(it)));
  closeBtn.addEventListener('click', close);
  $('.rl-veil').addEventListener('click', close);
  overlay.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (a) {
      e.preventDefault();
      close();
      setTimeout(() => { if (lenis) lenis.scrollTo(a.getAttribute('href')); else document.querySelector(a.getAttribute('href'))?.scrollIntoView({ behavior: 'smooth' }); }, T() ? 350 : 0);
      return;
    }
    if (e.target === overlay || e.target.classList.contains('rl-stage')) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
    else if (overlay.dataset.open === 'true' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) step(e.key === 'ArrowRight' ? 1 : -1);
  });
}
