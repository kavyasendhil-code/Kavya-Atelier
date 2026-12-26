import './mail-link.js';
// About page: the same navbar, phone dock, theme button and footer as the home page.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initCrest, NAV_ITEMS } from './crest-nav.js';
import { initFooter } from './footer.js';
import './data.js';
import './style.css';
import './about.css';
gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
root.classList.add('js');
try { const t = sessionStorage.getItem('ka-theme'); if (t) root.classList.toggle('dark', t === 'dark'); } catch {}

// links back to the home page sections
const full = (h) => (h === '#hero' ? '/' : h.startsWith('#') ? '/' + h : h);
const items = NAV_ITEMS.map((n) => ({ ...n, href: full(n.href) }));
const here = items.findIndex((n) => n.href === '/about.html');
const crest = initCrest(document.getElementById('crest'), items, { start: here });
crest.sync(here);

// theme button (the new theme grows out of the pressed button)
function toggleTheme(origin) {
  const flip = () => { root.classList.toggle('dark'); try { sessionStorage.setItem('ka-theme', root.classList.contains('dark') ? 'dark' : 'light'); } catch {} };
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) { flip(); return; }
  const r = origin.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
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

// phone menu
const burger = document.querySelector('.nav__menu'), menu = document.querySelector('.menu');
function setMenu(open) {
  menu.classList.toggle('open', open); menu.setAttribute('aria-hidden', String(!open));
  burger.setAttribute('aria-expanded', String(open)); burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  root.classList.toggle('menu-open', open);
}
burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

// phone bottom dock (same icons as the home page)
const icons = {
  Home: '<path d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  Services: '<path d="M4 20 20 4M7 17l-3 3M14 4l6 6-3 3-6-6z"/><path d="M9 9l1.5 1.5"/>',
  Projects: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  Process: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.5 6H14a3 3 0 0 1 0 6h-4a3 3 0 0 0 0 6h5.5"/>',
  About: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c.9-4 4-6 7.5-6s6.6 2 7.5 6"/>',
  Reviews: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8 6.8 19.6l1-5.8L3.5 9.7l5.9-.9z"/>',
  Enquiry: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>',
};
const dock = document.createElement('nav');
dock.className = 'mdock'; dock.setAttribute('aria-label', 'Sections');
dock.innerHTML = items.map((n) => `<a href="${n.href}" aria-label="${n.label}"${n.label === 'About' ? ' class="on"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${icons[n.label]}</svg></a>`).join('')
  + '<button type="button" class="mdock__theme" aria-label="Toggle dark mode"><svg viewBox="0 0 24 24" class="sun" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><svg viewBox="0 0 24 24" class="moon" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg></button>';
document.body.appendChild(dock);
const dt = dock.querySelector('.mdock__theme');
dt.addEventListener('click', () => toggleTheme(dt));

// navbar hides when scrolling down, returns when scrolling up
const nav = document.querySelector('.nav');
let last = scrollY;
addEventListener('scroll', () => {
  const y = scrollY;
  if (y < 80) nav.classList.remove('nav--hidden'); else if (y > last + 4) nav.classList.add('nav--hidden'); else if (y < last - 4) nav.classList.remove('nav--hidden');
  last = y;
}, { passive: true });

initFooter();
document.querySelector('.ftr__top-btn')?.addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); });

// about blocks fade in as they scroll into view
const els = document.querySelectorAll('.about [data-reveal]');
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  els.forEach((el) => io.observe(el));
} else els.forEach((el) => el.classList.add('in'));

// sunlight on the room sketch: it only moves when the cursor does. The sun sits outside the windows; the beams lean as the cursor moves across the picture.
const lit = document.querySelector('.ab-hero__img--sketch');
if (lit) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let tx = 50, ty = 50, cx = 50, cy = 50, run = false;
  const paint = () => lit.style.setProperty('--fx', ((cx - 50) * 1.3).toFixed(2));   // sun patches slide along the floor, shafts lean with them
  const tick = () => {
    cx += (tx - cx) * 0.09; cy += (ty - cy) * 0.09; paint();
    if (Math.abs(tx - cx) + Math.abs(ty - cy) > 0.02) requestAnimationFrame(tick); else run = false;
  };
  paint();
  if (!still) lit.addEventListener('pointermove', (e) => {
    const r = lit.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width) * 100; ty = ((e.clientY - r.top) / r.height) * 100;
    if (!run) { run = true; requestAnimationFrame(tick); }
  });
}

// "How we solve it" (pinned stage).
//  Desktop: the pairs start small around the headline, then grow and spread to the four corners while the headline stays in the middle.
//  Phone: plain stacked cards (CSS only, see about.css).
const flow = document.getElementById('abFlow');
if (flow && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const stage = flow.querySelector('.ab-flow__stage');
  const pairs = [...flow.querySelectorAll('.ab-fl')];
  const mm = gsap.matchMedia();
  mm.add('(min-width: 701px)', () => {
    flow.classList.add('ab-flow--on');
    const FROM = [[0.19, 0.5], [0.5, 0.16], [0.81, 0.5], [0.5, 0.84]];   // left-middle, top-centre, right-middle, bottom-centre
    const tl = gsap.timeline({ defaults: { ease: 'none' },
      scrollTrigger: { trigger: flow, start: 'top top', end: 'bottom bottom', scrub: 0.7, invalidateOnRefresh: true } });
    pairs.forEach((el, i) => {
      tl.fromTo(el,
        { x: () => FROM[i][0] * stage.clientWidth - (el.offsetLeft + el.offsetWidth / 2),
          y: () => FROM[i][1] * stage.clientHeight - (el.offsetTop + el.offsetHeight / 2), scale: 0.7 },
        { x: 0, y: 0, scale: 1, ease: 'power2.inOut', duration: 0.62 }, 0.12);
    });
    // the headline changes while the cards are travelling, not after: the first line lifts away as the cards start to move, and the second settles in before they land
    tl.fromTo('.ab-flow__title:not(.ab-flow__after)', { opacity: 1, y: 0 }, { opacity: 0, y: -16, duration: 0.2 }, 0.14)
      .fromTo('.ab-flow__after', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.24 }, 0.25)
      .to({}, { duration: 0.1 }, 0.9);   // hold the final picture
    return () => { flow.classList.remove('ab-flow--on'); gsap.set([...pairs, '.ab-flow__title', '.ab-flow__after'], { clearProps: 'all' }); };
  });
  addEventListener('load', () => ScrollTrigger.refresh());
}
