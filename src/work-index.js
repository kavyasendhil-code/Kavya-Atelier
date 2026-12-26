import './mail-link.js';
import gsap from 'gsap';
import Lenis from 'lenis';
import { projects } from './projects.js';
import './work-page.css';
import './work-index.css';

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const back = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const cats = [...new Set(projects.map((p) => p.category).filter(Boolean))];
const count = (c) => projects.filter((p) => !c || p.category === c).length;

document.getElementById('ow').innerHTML = `
  <a class="wp-back ow-back" href="/#work">${back}<span>Home</span></a>
  <header class="ow-head">
    <h1 class="ow-title"><span>Our Work</span></h1>
    <p class="ow-lead">Where ideas turn into spaces<br />we design places worth experiencing</p>
  </header>
  <nav class="ow-filters" aria-label="Filter projects">
    <button class="ow-pill is-on" data-cat="">All <sup>(${count('')})</sup></button>
    ${cats.map((c) => `<button class="ow-pill" data-cat="${esc(c)}">${esc(c)} <sup>(${count(c)})</sup></button>`).join('')}
  </nav>
  <section class="ow-grid">
    ${projects.map((p) => `<a class="ow-tile" data-cat="${esc(p.category)}" href="${p.href}">
        <figure class="ow-tile__img">${p.cardImage ? `<img src="${esc(p.cardImage)}" alt="" loading="lazy" draggable="false" />` : ''}</figure>
        <div class="ow-tile__meta"><h2>${esc(p.title)}</h2><span>${esc(p.category)} · ${esc(p.year)}</span></div>
      </a>`).join('')}
  </section>`;

const tiles = [...document.querySelectorAll('.ow-tile')];
document.querySelectorAll('.ow-pill').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('.ow-pill').forEach((x) => x.classList.toggle('is-on', x === b));
  tiles.forEach((t) => { t.hidden = !!b.dataset.cat && t.dataset.cat !== b.dataset.cat; });
}));
document.querySelectorAll('a[href="#"]').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));

const lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  gsap.from('.ow-title span', { yPercent: 110, duration: 1.2, ease: 'power4.out' });
  gsap.from('.ow-lead, .ow-filters', { y: 24, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.1, delay: 0.3 });
  gsap.from('.ow-tile', { y: 60, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.12, delay: 0.5 });
}
