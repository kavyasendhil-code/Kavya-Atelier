import './mail-link.js';
import gsap from 'gsap';
import { trackWhatsApp } from './lead.js';
trackWhatsApp('Home page');
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initHeroBg } from './hero-bg.js';
import { initCrest, NAV_ITEMS } from './crest-nav.js';
import { initReviews } from './reviews.js';
import { initFooter } from './footer.js';
import { initFeel } from './feel.js';
import { projects } from './projects.js';
import { siteImages } from './data.js';
import { cardColour } from './card-colour.js';
import { initProjectOpen } from './project-open.js';
import './services.js';
import { initCompare } from './compare.js';
import logoSvgRaw from '../public/logo.svg?raw';
import './style.css';

gsap.registerPlugin(ScrollTrigger);

const arrow = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg>`;

const track = document.querySelector('.work__track');
const end = document.querySelector('.work__end');

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
projects.forEach((p, i) => {
  const card = document.createElement('article');
  card.className = 'card';
  card.style.setProperty('--bg', '#ffffff');
  card.style.setProperty('--fg', '#111111');
  card.innerHTML = `
    <a class="card__link" href="${esc(p.href)}" aria-label="${esc(p.title)}">
      <div class="card__img">${p.cardImage ? `<img src="${esc(p.cardImage)}" alt="" draggable="false" decoding="async"${i > 1 ? ' loading="lazy"' : ''} />` : ''}</div>
      <div class="card__foot">
        <div class="card__meta">
          <span class="pill">${esc(p.year)}</span>
          <span class="meta-c">${esc(p.category)}</span>
          <span class="meta-r">${esc(p.type)}</span>
        </div>
        <h3 class="card__name" data-text="${esc(p.title)}"><span>${esc(p.title)}</span></h3>
        <span class="arrow">${arrow}</span>
      </div>
    </a>`;
  track.insertBefore(card, end);

  if (p.cardImage) cardColour(p.cardImage).then((c) => { if (c) { card.style.setProperty('--bg', c.bg); card.style.setProperty('--fg', c.fg); } });
});

// ---- Smooth scroll ----
const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true });   // softer, longer glide
// Menu jumps glide: slow start, smooth middle, soft landing, and the time grows with the distance so a long trip never looks like a snap.
const glide = (target, extra = {}) => {
  const el = typeof target === 'string' ? document.querySelector(target) : null;
  const y = typeof target === 'number' ? target : el ? el.getBoundingClientRect().top + lenis.scroll : lenis.scroll;
  const dist = Math.abs(y - lenis.scroll);
  lenis.scrollTo(target, { lerp: 1, duration: Math.min(3, Math.max(0.9, 0.8 + dist / 4500)), easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), ...extra });
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
// The yellow intro plays only when someone opens the address directly or reloads the page.
// Arriving from another page of this site (Home / Go Back links) or with the browser's back button skips it.
const navType = (performance.getEntriesByType('navigation')[0] || {}).type;
const fromThisSite = !!document.referrer && new URL(document.referrer).origin === location.origin;
const cameBack = navType !== 'reload' && (navType === 'back_forward' || fromThisSite);
const skipIntro = new URLSearchParams(location.search).has('skip') || reduced || cameBack;
if (!skipIntro) { lenis.stop(); document.documentElement.classList.add('intro-lock'); }
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

// ---- Pinned horizontal scroll (laptops), 1:1 linear. Phones and tablets get a parallax list instead ----
ScrollTrigger.matchMedia({
  '(min-width: 1024px)': () => {
    const dist = () => track.scrollWidth - window.innerWidth;
    const slide = gsap.to(track, {
      x: () => -dist(),
      ease: 'none',
      scrollTrigger: {
        trigger: '.work',
        pin: true,
        start: 'top top',
        end: () => '+=' + dist(),
        scrub: true,
        invalidateOnRefresh: true,
      },
    });
    // each next picture starts smaller and lower, with the card's colour around it, and grows to full size as its card slides in
    if (reduced) return;
    gsap.utils.toArray('.card').slice(1).forEach((card) => {
      const img = card.querySelector('.card__img img'); if (!img) return;
      gsap.fromTo(img, { yPercent: 30, scale: 0.9 }, { yPercent: 0, scale: 1, ease: 'power4.out',
        scrollTrigger: { trigger: card, containerAnimation: slide, start: 'left right', end: 'left left', scrub: true } });
    });
  },
  '(max-width: 1023px)': () => {
    // Parallax list: every project is pinned in the same place. Scrolling wipes the next picture up over the last one, each picture
    // drifting at its own speed inside the frame, while the words below stay put and change. One step = a short rest, then the change.
    const pages = [...track.querySelectorAll('.card, .work__end')], last = pages.length - 1;
    const words = (p) => p.querySelectorAll('.card__meta, .card__name, .arrow'), pic = (p) => p.querySelector('.card__img img');
    track.style.setProperty('--pages', pages.length);
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: track, start: 'top top', end: 'bottom bottom', scrub: true } });
    pages.slice(1).forEach((p, i) => {
      const at = i + 0.2, was = pages[i], end = p.matches('.work__end');
      tl.fromTo(p, { visibility: 'hidden' }, { visibility: 'visible', duration: 0.001 }, at);
      if (end) tl.fromTo(p, { yPercent: 100 }, { yPercent: 0, duration: 0.8 }, at);   // the closing panel slides up whole, heading first
      else tl.fromTo(p.querySelector('.card__img'), { clipPath: 'inset(100% 0% -20% 0%)' }, { clipPath: 'inset(0% 0% -20% 0%)', duration: 0.8 }, at);
      if (pic(was)) tl.to(pic(was), { yPercent: -25, duration: 0.8 }, at);
      if (pic(p)) tl.fromTo(pic(p), { yPercent: 25 }, { yPercent: 0, duration: 0.8 }, at);
      if (!end) tl.to(words(was), { opacity: 0, duration: 0.2 }, at + 0.2)
        .fromTo(p.querySelector('.card__foot'), { opacity: 0 }, { opacity: 1, duration: 0.2 }, at + 0.3)
        .fromTo(words(p), { opacity: 0 }, { opacity: 1, duration: 0.2 }, at + 0.5);
    });
    tl.to({}, { duration: 0.5 }, last);   // the closing panel rests before the page moves on
    return () => track.style.removeProperty('--pages');
  },
});

if (projects.length) initProjectOpen({ lenis, track, projects, reduced, steps: () => (track.offsetHeight - track.querySelector('.card').offsetHeight) / (projects.length + 0.5) });

// links with no page yet shouldn't jump to the top
document.querySelectorAll('.card__link[href="#"], .more[href="#"]').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));

// ---- Theme toggle ----
// The new theme is revealed as a circle that grows from the exact spot of the button that was pressed (View Transitions API;
// browsers without it, and people who prefer reduced motion, just get the instant switch).
function toggleTheme(origin) {
  const root = document.documentElement;
  const flip = () => { root.classList.toggle('dark'); try { sessionStorage.setItem('ka-theme', root.classList.contains('dark') ? 'dark' : 'light'); } catch {} };
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) { flip(); return; }
  const r = origin.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.classList.add('theming');
  const vt = document.startViewTransition(flip);
  vt.finished.finally(() => root.classList.remove('theming'));
  vt.ready.then(() => {
    root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 850, easing: 'cubic-bezier(.65, 0, .25, 1)', pseudoElement: '::view-transition-new(root)' });
  }).catch(() => {});
}
const themeBtn = document.getElementById('theme');
themeBtn.addEventListener('click', () => toggleTheme(themeBtn));

// ---- Hero ----
const nav = document.querySelector('.nav');
nav.classList.add('on-hero');
ScrollTrigger.create({
  trigger: '#services', start: 'top top+=53',
  onEnter: () => nav.classList.remove('on-hero'),
  onLeaveBack: () => nav.classList.add('on-hero'),
});

// hero entrance (plays as the intro opens, or straight away when skipped)
let heroIn = gsap.timeline({ paused: true, defaults: { ease: 'power4.out' } });
if (!reduced) {
  heroIn
    .from('.hero__bg', { scale: 1.25, duration: 2.4, ease: 'power3.out' }, 0)
    .from('.hero__word .inner', { yPercent: 110, duration: 1.4 }, 0.35)
    .from('.hero__bar, .hero__side > *, .hero__scroll', { opacity: 0, y: 16, duration: 1, stagger: 0.1 }, 1);

  // flowing, cursor-reactive backdrop (WebGL); the plain <img> remains as fallback
  initHeroBg(document.querySelector('.hero__bg'), document.querySelector('.hero__bg img'), document.querySelector('.hero'));
}

// ---- Letter portal: scrolling zooms the whole wordmark into the loop of the "A" in "Atelier" ----
// The wordmark is drawn as live SVG vector paths (traced from the logo), so every edge stays razor-sharp at any zoom.
if (!reduced) {
  const heroEl = document.querySelector('.hero');
  const bgEl = document.querySelector('.hero__bg');
  const line = document.querySelector('.hero__word .line');
  heroEl.classList.add('portal-on');
  const pathD = /d="([^"]+)"/.exec(logoSvgRaw)[1];
  // HERO-EXPERIMENT: "Kavya" slides in from the left, "Atelier" from the right (backup of the original: .backup/main.js.before-hero-slide)
  // The y of "Kavya" hangs below the line that splits the two words, so it is drawn whole with Kavya (outline #3 of the logo)
  const subs = pathD.split(/(?=M)/).filter(Boolean);
  const yD = subs[3], restD = subs.filter((_, i) => i !== 3).join('');
  const row = (id, cls, d) => `<g clip-path="url(#${id})"><g class="${cls}"><path fill="#0a0a0a" fill-rule="evenodd" d="${d}"/></g></g>`;
  heroEl.insertAdjacentHTML('beforeend',
    `<svg class="hero__ink" aria-hidden="true"><defs>
       <clipPath id="hk"><rect x="-4000" y="-4000" width="9500" height="4372"/></clipPath>
       <clipPath id="ha"><rect x="-4000" y="371" width="9500" height="4000"/></clipPath>
     </defs><g>${row('hk', 'hk-slide', restD)}<g class="hk-slide"><path fill="#0a0a0a" fill-rule="evenodd" d="${yD}"/></g>${row('ha', 'ha-slide', restD)}</g></svg>`);
  const ink = heroEl.querySelector('.hero__ink > g');
  heroEl.classList.add('portal-ready');
  heroIn
    .fromTo('.hk-slide', { x: -2400 }, { x: 0, duration: 2.1, ease: 'power4.out' }, 0.35)
    .fromTo('.ha-slide', { x: 2400 }, { x: 0, duration: 2.1, ease: 'power4.out' }, 0.55);

  // the A's opening, measured on the logo (1470 x 696): inscribed circle centre and radius
  const HOLE = { x: 484, y: 606, r: 37.6, w: 1470, h: 696 };
  const geo = () => {
    const W = heroEl.clientWidth, H = heroEl.clientHeight;
    const lw = line.offsetWidth, k = lw / HOLE.w, lh = HOLE.h * k;
    const lx = (W - lw) / 2, ly = (H - lh) / 2;
    const ox = lx + HOLE.x * k, oy = ly + HOLE.y * k;
    const S = (Math.hypot(W, H) / 2 / (HOLE.r * k)) * 1.1;
    return { W, H, k, lx, ly, ox, oy, S };
  };
  const HERO_TAIL = 0.3;   // a short hold after the zoom; Services starts rising 0.4 screens before it ends, so the white page is not left empty
  document.documentElement.style.setProperty('--hero-overlap', String(HERO_TAIL + 0.4));
  const prog = { p: 0 };
  const apply = () => {
    const g = geo(), p = prog.p;
    const e = Math.min(1, p / 0.8), mv = e * e * (3 - 2 * e);      // bring the opening to the screen centre
    const s = Math.exp(p * Math.log(g.S));                          // exponential: a steady-feeling dive
    const tx = (g.W / 2 - g.ox) * mv, ty = (g.H / 2 - g.oy) * mv;
    ink.setAttribute('transform',
      `translate(${tx} ${ty}) translate(${g.ox} ${g.oy}) scale(${s}) translate(${-g.ox} ${-g.oy}) translate(${g.lx} ${g.ly}) scale(${g.k})`);
    ink.parentNode.style.visibility = p > 0.995 ? 'hidden' : 'visible';
    bgEl.style.opacity = String(1 - Math.min(1, p / 0.45));         // the backdrop lines melt into the portal's flat teal
  };
  apply();
  gsap.timeline({
    scrollTrigger: { trigger: '.hero', start: 'top top', end: () => '+=' + innerHeight * (2.3 + HERO_TAIL), pin: true, scrub: 0.5, invalidateOnRefresh: true, refreshPriority: 1 },
  })
    // the zoom finishes in the first 2.3 screens; the last screen of pin is empty so Services only rises once the A's lines are gone
    .to(prog, { p: 1, ease: 'none', duration: 2.3, onUpdate: apply }, 0)
    .to('.hero__side, .hero__scroll', { opacity: 0, duration: 0.3, ease: 'none' }, 0)
    .to({}, { duration: HERO_TAIL }, 2.3);
  addEventListener('resize', apply);

  // One scroll is enough: the first nudge down from the top plays the whole letter-zoom by itself, a nudge up inside it rewinds it.
  let auto = false;
  lenis.on('virtual-scroll', ({ deltaY }) => {
    if (auto || reduced || Math.abs(deltaY) < 0.5) return;   // any real wheel notch counts, even the tiny ones some mice send
    const end = innerHeight * 2.3, y = lenis.scroll;
    const down = deltaY > 0;
    if (down ? y > innerHeight * 0.2 : (y <= 0 || y > end + 4)) return;   // only from the top going down, or back up from inside the zoom
    auto = true;
    glide(down ? end : 0, { lock: true, duration: down ? 1.3 : 0.9, onComplete: () => { auto = false; } });
  });
}

// ---- "Ka" split intro ----
const introEl = document.querySelector('.intro');
if (skipIntro) {
  introEl.remove();
  heroIn.play();
} else {
  const L = '.intro__half--l', R = '.intro__half--r';
  const done = () => {
    introEl.remove();
    document.documentElement.classList.remove('intro-lock');
    lenis.start();
    ScrollTrigger.refresh();
  };
  const introTl = gsap.timeline({ onComplete: done })
    // 1. Ka rises into the centre
    .from('.ka', { yPercent: 60, opacity: 0, duration: 1.1, ease: 'power3.out' }, 0.2)
    // 2. hold, then 3. the screen splits; the K and the a drift apart with their halves
    .to(L, { xPercent: -100, duration: 1.5, ease: 'power4.inOut' }, 1.9)
    .to(R, { xPercent: 100, duration: 1.5, ease: 'power4.inOut' }, 1.9)
    .to(`${L} .ka`, { x: -70, duration: 1.5, ease: 'power4.inOut' }, 1.9)
    .to(`${R} .ka`, { x: 70, duration: 1.5, ease: 'power4.inOut' }, 1.9)
    // 4. through the gap: backdrop zooms in, full logo rises (hero entrance)
    .add(() => heroIn.play(), 2.0)
    // 5. nav fades in
    .fromTo('.nav', { opacity: 0 }, { opacity: 1, duration: 0.8, ease: 'power2.out', clearProps: 'opacity' }, 3.0);

  // dev helper: /?t=2.9 freezes the intro at that second so frames can be inspected
  const freeze = new URLSearchParams(location.search).get('t');
  if (freeze !== null) introTl.pause(parseFloat(freeze));
}

// ---- Crest liquid navigation (desktop) ----
initReviews({ lenis });
initFooter();
initFeel();
const crest = initCrest(document.getElementById('crest'));

// ---- Navbar (dummy links) + mobile menu ----
const burger = document.querySelector('.nav__menu');
const menu = document.querySelector('.menu');
function setMenu(open) {
  menu.classList.toggle('open', open);
  menu.setAttribute('aria-hidden', String(!open));
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  document.documentElement.classList.toggle('menu-open', open);
  open ? lenis.stop() : lenis.start();
}
burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
document.querySelectorAll('.nav a[href^="#"], .menu a[href^="#"], .ftr a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (a.closest('.menu')) setMenu(false);   // the page is frozen while the phone menu is open, so close it first or the scroll is ignored
    if (id === '#hero') { e.preventDefault(); glide(0, { duration: 1.6 }); }   // hero is pinned, so its own offset is not a scroll target
    else if (id.length > 1 && document.querySelector(id)) { e.preventDefault(); glide(id); }
    else if (id === '#') e.preventDefault();
  });
});

// ---- Process: Z-axis zig-zag depth carousel (see depth-gallery-prompt.md). A looping row of photos runs along
// the depth axis, even items on the left and odd on the right. Page scroll (pinned section) moves the row toward the
// camera, the camera sways to the active side, items fade in from fog, blur at the extremes, and it snaps to the nearest. ----
{
  const sec = document.querySelector('#process');
  const stage = sec.querySelector('.process__stage');
  const capBox = sec.querySelector('.process__caption');
  const floorEl = sec.querySelector('.process__floor');
  const dust = sec.querySelector('.process__dust');
  const countEl = sec.querySelector('.process__count');
  const headEl = sec.querySelector('.process__head');   // the big title vanishes as soon as the carousel starts moving
  // each process stage has two slides: a picture of it, then a card that explains it.
  // To use a real picture set `img: '/img/process/consultation.jpg'` on that stage.
  const stages = [
    { t: 'Initial Consultation', l: 'Understanding your vision.', d: 'Every project begins with a conversation. We understand your requirements, preferences, budget, timeline and expectations to establish a clear direction for the project.', img: '' },
    { t: 'Site Visit', l: 'Understanding the space.', d: 'We visit the site to assess existing conditions, take measurements and understand the possibilities and constraints of the space before moving forward with the design.', img: '' },
    { t: 'Concept Development', l: 'Shaping the design direction.', d: 'We translate your requirements into design concepts, exploring layouts, spatial planning, materials and aesthetics to establish a cohesive design direction.', img: '' },
    { t: 'Execution & Site Supervision', l: 'Turning designs into reality.', d: 'Our team coordinates with vendors and contractors, monitors site progress and oversees the execution to ensure the work follows the approved drawings, specifications and quality expectations.', img: '' },
    { t: 'Final Styling & Handover', l: 'The final details matter.', d: 'We complete the finishing touches, review the executed work and prepare the space for handover. Every detail is checked to ensure the completed space is ready to be experienced.', img: '' },
  ];
  stages.forEach((s, i) => { s.img = siteImages['process-' + (i + 1)] || s.img; });   // pictures added in the dashboard
  // one card per stage: a picture on top (a placeholder until one is added in the dashboard) and the text below it
  const items = stages.map((s, i) => ({ kind: 'info', step: i, t: s.t, l: s.l, d: s.d, img: s.img }));
  const N = items.length;

  // constants (world units), tune here
  const SPACING = 15, CAM_Z = 18, CAM_H = 7.2, SIZE = 11.5, DEPTH = SPACING * N;
  const FOG_FAR = [60, 50], FOG_NEAR = [5, 7];
  const EASE = 0.14;
  const mobile = () => innerWidth < 768;
  const X_OFFSET = () => (mobile() ? 1.8 : 3);

  const slide = (it) => it.kind === 'info'
    ? `<div class="dg__info"><div class="dg__pic">${it.img ? `<img src="${esc(it.img)}" alt="" draggable="false" />` : '<i></i><b>Image</b>'}</div><span>${String(it.step + 1).padStart(2, '0')}</span><h4>${it.t}</h4><p>${it.d}</p></div>`
    : it.img ? `<img src="${esc(it.img)}" alt="" draggable="false" />`
    : `<div class="dg__ph"><i></i><span>Image</span><em>${it.t}</em></div>`;
  stage.innerHTML = items.map((it) => `<button class="dg dg--${it.kind}" type="button" tabindex="-1" aria-label="${it.t}: ${it.l}">${slide(it)}</button>`).join('');
  capBox.innerHTML = items.map((it) => `<div class="pcap"><h3>${it.t}</h3><p>${it.l}</p></div>`).join('');
  dust.innerHTML = Array.from({ length: 16 }, (_, i) => `<i style="left:${(i * 37 + 11) % 100}%;top:${(i * 53 + 7) % 70}%;--s:${2 + (i % 3)}px;--t:${9 + (i % 5) * 2}s;--dl:${-(i * 1.3).toFixed(1)}s"></i>`).join('');
  const els = [...stage.querySelectorAll('.dg')], caps = [...capBox.querySelectorAll('.pcap')];

  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  let U = 30, Wp = 0, Hp = 0, horizonY = 0, cx = 0;
  const layout = () => {
    const vw = innerWidth, vh = sec.clientHeight || innerHeight;
    U = mobile() ? Math.min(vh * 0.056, vw * 0.08) : Math.min(vh * 0.054, vw * 0.04);   // phones are width-limited: make the pictures big enough to read
    Hp = SIZE * U; Wp = Hp * 0.75; cx = vw / 2; horizonY = vh * 0.4;
    let floorY = horizonY + CAM_H * U, capGap = 22, capShown = true;
    if (mobile()) {
      // phones: the card sits between the PROCESS title and the text under it, and never covers either.
      // Too little height: the card gets shorter first; on very short screens the text below goes (the card says the same)
      capGap = 32;
      const top = headEl.offsetTop + headEl.offsetHeight + 24, capH = Math.max(...caps.map((e) => e.offsetHeight));
      let room = vh - top - capGap - capH - 28;
      if (room < 320) { capShown = false; room = vh - top - 36; }
      Hp = Math.min(Hp, room);
      floorY = Math.min(Math.max(floorY, top + Hp), top + room);
      horizonY = floorY - CAM_H * U;
    }
    capBox.style.visibility = capShown ? '' : 'hidden';
    els.forEach((e) => { e.style.width = Wp + 'px'; e.style.height = Hp + 'px'; });
    floorEl.style.top = floorY + 'px';
    capBox.style.top = floorY + capGap + 'px';
  };

  let current = 0, target = 0, activeIdx = -1;
  const render = () => {
    const xo = X_OFFSET(), osc = xo * (mobile() ? 0.5 : 0.35);
    const sway = !reduced;
    // at rest only the first picture is there, dead centre under the title; scrolling lets the rest zig-zag in and the title go
    const k = smooth(0, 0.35, current);
    headEl.style.opacity = String((1 - (mobile() ? smooth(0, 0.18, current) : k)).toFixed(3));   // phones: gone before the growing card reaches it
    const sv = -Math.cos(current * Math.PI);
    const tilt = sway ? osc * Math.sign(sv) * Math.pow(Math.abs(sv), 0.85) : 0;
    for (let i = 0; i < N; i++) {
      let z = SPACING * (current - i);
      const lo = CAM_Z - DEPTH;
      z = ((z - lo) % DEPTH + DEPTH) % DEPTH + lo;          // wrap into [CAM_Z - DEPTH, CAM_Z)
      const el = els[i];
      if (z <= -60 || z >= 14) { el.style.visibility = 'hidden'; continue; }
      const d = CAM_Z - z, sc = CAM_Z / d;
      const x = ((i % 2 === 0 ? -xo : xo) - tilt) * k;
      const px = cx + x * U * sc, py = horizonY + CAM_H * U * sc;
      // on the final slide nothing is left standing behind it: earlier slides fade out as it arrives
      const op = smooth(FOG_FAR[0], FOG_FAR[1], d) * smooth(FOG_NEAR[0], FOG_NEAR[1], d) * (i < N - 2 ? 1 - smooth(N - 2, N - 1, current) : 1) * (i === 0 ? 1 : k);
      const br = 0.35 + 0.65 * smooth(60, 22, d);
      const blur = reduced ? 0 : d > 34 ? (d - 34) * 0.14 : d < 12 ? (12 - d) * 0.9 : 0;
      el.style.visibility = op < 0.01 ? 'hidden' : 'visible';
      el.style.opacity = op.toFixed(3);
      el.style.transform = `translate3d(${(px - Wp / 2).toFixed(1)}px, ${(py - Hp).toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
      const bl = Math.min(blur, 5);                     // capped: big blurred layers are the costliest thing here
      el.style.filter = br > 0.99 && bl <= 0.3 ? 'none' : `brightness(${br.toFixed(2)})${bl > 0.3 ? ` blur(${bl.toFixed(1)}px)` : ''}`;
      el.style.zIndex = String(Math.round(1000 - d * 10));
    }
    // the line of text under the cards only shows when a slide is sitting in place; while scrolling it fades away
    capBox.style.opacity = reduced ? '1' : String((1 - smooth(mobile() ? 0.03 : 0.06, mobile() ? 0.13 : 0.28, Math.abs(current - Math.round(current)))).toFixed(3));
    const idx = ((Math.round(current) % N) + N) % N;
    if (idx !== activeIdx) {
      activeIdx = idx;
      caps.forEach((c, k) => c.classList.toggle('is-on', k === idx));
      els.forEach((e, k) => {
        k === idx ? e.setAttribute('aria-current', 'true') : e.removeAttribute('aria-current');
        const dd = Math.min(Math.abs(k - idx), N - Math.abs(k - idx));
        e.classList.toggle('dg--refl', dd === 0);
      });
      countEl.innerHTML = `<b>${String(items[idx].step + 1).padStart(2, '0')}</b> / ${String(stages.length).padStart(2, '0')}`;
    }
  };

  // The loop only runs while the slides are still easing toward the scroll position, then it sleeps.
  // Any scroll update wakes it (no on-screen gating, so it can never get stuck asleep).
  let last = 0, awake = false;
  const tick = () => {
    const t = performance.now();                       // the gsap ticker passes seconds, so time it here in ms
    const dt60 = Math.min(Math.max((t - last) / 16.667, 0), 4) || 1; last = t;
    current += (target - current) * (1 - Math.pow(1 - EASE, dt60));
    if (Math.abs(target - current) < 0.0005) { current = target; render(); awake = false; gsap.ticker.remove(tick); return; }
    render();
  };
  const wake = () => { if (!awake) { awake = true; last = performance.now(); gsap.ticker.add(tick); } };

  layout(); render();
  addEventListener('resize', () => { layout(); render(); });

  // page scroll is the input: progress across the pinned section maps onto slide units
  const st = ScrollTrigger.create({
    trigger: sec, start: 'top top', end: () => '+=' + innerHeight * (N - 1) * 0.55, pin: true, anticipatePin: 1, invalidateOnRefresh: true,
    onUpdate: (s) => { target = s.progress * (N - 1); wake(); },
    onRefresh: (s) => { layout(); target = s.progress * (N - 1); wake(); },
  });

  // no snapping: wherever the scroll is left, the slides stay exactly there
  const goTo = (idx) => {
    idx = Math.max(0, Math.min(N - 1, idx));
    lenis.scrollTo(st.start + (idx / (N - 1)) * (st.end - st.start), { duration: 0.8 + 0.05 * Math.abs(idx - Math.round(target)) });
  };
  els.forEach((e, k) => e.addEventListener('click', () => { if (k !== activeIdx) goTo(k); }));
  addEventListener('keydown', (e) => {
    if (!st.isActive) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); goTo(Math.round(target) + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); goTo(Math.round(target) - 1); }
  });
}

// ---- Renovation before/after ----
document.querySelectorAll('.cmp').forEach(initCompare);

// ---- Services: rows reveal as they enter ----
if (!reduced) {
  gsap.utils.toArray('.services__intro, .spill').forEach((el) => {
    gsap.from(el, { y: 40, opacity: 0, duration: 0.6, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
  });
  // Laptops: as the next card slides over, the one beneath tilts back, shrinks and greys.
  // Phones and tablets: cards hold still and the next one slides over (style.css)
  gsap.matchMedia().add('(min-width: 1024px)', () => {
    const cards = gsap.utils.toArray('.sitem .scard');
    cards.forEach((card, i) => {
      const next = cards[i + 1]; if (!next) return;
      gsap.fromTo(card, { scale: 1, rotationX: 0, filter: 'brightness(1)' }, { scale: 0.93, rotationX: 5, transformPerspective: 1400, filter: 'brightness(0.6)', ease: 'none',
        scrollTrigger: { trigger: next.parentElement, start: 'top bottom', end: 'top top', scrub: true } });
    });
  });
  gsap.from('.services__title span', { yPercent: 105, duration: 0.75, stagger: 0.07, ease: 'power4.out', scrollTrigger: { trigger: '.services__top', start: 'top 105%' } });
}

// ---- Navbar hides on scroll down, returns on scroll up (or when the cursor moves near the top edge) ----
addEventListener('pointermove', (e) => {
  if (e.clientY <= 90 && nav.classList.contains('nav--hidden')) nav.classList.remove('nav--hidden');
}, { passive: true });
lenis.on('scroll', ({ scroll, direction }) => {
  if (document.documentElement.classList.contains('menu-open')) return;
  if (scroll < 80) nav.classList.remove('nav--hidden');
  else if (direction > 0) nav.classList.add('nav--hidden');
  else if (direction < 0) nav.classList.remove('nav--hidden');
});

// ---- Navbar: highlight the link for the section in view (Home / Projects) ----
const crestHashes = ['#hero', '#services', '#work', '#process', '/about.html', '#reviews', '#enquiry'];
// ---- Phone bottom dock: the same six sections as icons in a floating bar (the open section gets a white pill) + theme toggle ----
const dockIcons = {
  Home: '<path d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  Services: '<path d="M4 20 20 4M7 17l-3 3M14 4l6 6-3 3-6-6z"/><path d="M9 9l1.5 1.5"/>',
  Projects: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  Process: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.5 6H14a3 3 0 0 1 0 6h-4a3 3 0 0 0 0 6h5.5"/>',
  Reviews: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8 6.8 19.6l1-5.8L3.5 9.7l5.9-.9z"/>',
  About: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c.9-4 4-6 7.5-6s6.6 2 7.5 6"/>',
  Enquiry: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>',
};
const dock = document.createElement('nav');
dock.className = 'mdock'; dock.setAttribute('aria-label', 'Sections');
dock.innerHTML = NAV_ITEMS.map((n) => `<a href="${n.href}" aria-label="${n.label}"><svg viewBox="0 0 24 24" aria-hidden="true">${dockIcons[n.label]}</svg></a>`).join('')
  + `<button type="button" class="mdock__theme" aria-label="Toggle dark mode"><svg viewBox="0 0 24 24" class="sun" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><svg viewBox="0 0 24 24" class="moon" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg></button>`;
document.body.appendChild(dock);
const dockLinks = [...dock.querySelectorAll('a')];
dockLinks.forEach((a) => a.addEventListener('click', (e) => {
  const id = a.getAttribute('href');
  if (!id.startsWith('#')) return;   // About is its own page
  e.preventDefault();
  if (id === '#hero') glide(0, { duration: 1.6 }); else glide(id);
}));
// the dock gets out of the way while scrolling and comes back when a finger (or cursor) goes near the bottom edge
const hint = document.createElement('i'); hint.className = 'mdock-hint'; hint.setAttribute('aria-hidden', 'true'); document.body.appendChild(hint);
let dockHold = 0, dockNear = false;
const dockHide = () => { if (!dockNear && lenis.scroll > 80) dock.classList.add('mdock--away'); hint.classList.add('on'); };
const dockShow = () => { dock.classList.remove('mdock--away'); hint.classList.remove('on'); clearTimeout(dockHold); dockHold = setTimeout(() => { dockNear = false; dockHide(); }, 3200); };
lenis.on('scroll', () => { if (!dockNear) dockHide(); });
const nearEdge = (e) => {
  const { clientX: x, clientY: y } = e.touches ? e.touches[0] : e;
  if (y <= innerHeight - 110) return false;
  if (!dock.classList.contains('mdock--away')) return true;   // already open: stay open while the finger is on it
  // a button sits down there too (the project arrow, "See more", a service button): going for it must not open the dock on top of it
  return ![...document.querySelectorAll('.card .arrow, .work__line a, .scard__btn')].some((b) => {
    const r = b.getBoundingClientRect(); return r.width && x > r.left - 28 && x < r.right + 28 && y > r.top - 28 && y < r.bottom + 28; });
};
['touchstart', 'pointerdown', 'pointermove'].forEach((t) => addEventListener(t, (e) => {
  if (nearEdge(e)) { dockNear = true; dockShow(); } else dockNear = false;
}, { passive: true }));
addEventListener('touchend', () => { dockNear = false; }, { passive: true });
// a tap on the very bottom edge is for the dock: it must not also open the project lying under it
let edgeTap = false;
addEventListener('pointerdown', (e) => { edgeTap = e.pointerType !== 'mouse' && dock.classList.contains('mdock--away') && e.clientY > innerHeight - 60 && nearEdge(e); }, { passive: true, capture: true });
addEventListener('click', (e) => { if (edgeTap && e.target.closest('.card__link')) { e.preventDefault(); e.stopPropagation(); } edgeTap = false; }, true);
dock.addEventListener('pointerdown', () => { dockNear = true; dockShow(); }, { passive: true });
const dockTheme = dock.querySelector('.mdock__theme');
dockTheme.addEventListener('click', () => toggleTheme(dockTheme));
const setActive = (hash) => { crest.sync(crestHashes.indexOf(hash)); dockLinks.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === hash)); };
ScrollTrigger.create({ start: 0, end: () => innerHeight * 2.6 + innerHeight * 0.45, onToggle: (s) => s.isActive && setActive('#hero') });   // covers the whole letter-zoom pin
ScrollTrigger.create({ trigger: '.work', start: 'top 60%', end: 'bottom 40%', onToggle: (s) => s.isActive && setActive('#work') });
ScrollTrigger.create({ trigger: '#services', start: 'top 60%', end: 'bottom 40%', onToggle: (s) => s.isActive && setActive('#services') });
['process', 'reviews', 'enquiry'].forEach((id) =>
  ScrollTrigger.create({ trigger: '#' + id, start: 'top 60%', end: 'bottom 40%', onToggle: (s) => s.isActive && setActive('#' + id) }));

// ---- button arrows: slide down as the cursor gets close ----
{
  const btns = [...document.querySelectorAll('.scard__btn, .spill, .process__cta')];
  const R = 150;
  addEventListener('pointermove', (e) => {
    btns.forEach((b) => {
      const r = b.getBoundingClientRect();
      const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right), dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
      const p = Math.max(0, 1 - Math.hypot(dx, dy) / R);
      b.style.setProperty('--near', (p * p * (3 - 2 * p)).toFixed(3));
    });
  }, { passive: true });
}

// the KA logo leaves with the navbar once the footer's big wordmark reaches the top of the screen
const ftrEl = document.querySelector('.ftr');
const logoCheck = () => nav.classList.toggle('on-footer', ftrEl.getBoundingClientRect().top < 90);
lenis.on('scroll', logoCheck); addEventListener('scroll', logoCheck, { passive: true }); logoCheck();
