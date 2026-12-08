import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { projects } from './projects.js';
import './work-page.css';

// Studio WhatsApp number: country code + number, digits only
const WHATSAPP_NUMBER = '916385159722';

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const slug = new URLSearchParams(location.search).get('p');
const project = projects.find((x) => x.slug === slug && x.hasPage);
const root = document.getElementById('wp');

const back = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const next = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

if (!project) {
  root.innerHTML = `<header class="wp-hero"><a class="wp-back" href="/#work">${back}<span>Go Back</span></a>
    <h1 class="wp-title"><span class="wp-title__line"><span>NOT FOUND</span></span></h1></header>`;
} else {
  document.title = `${project.title} — Kavya Atelier`;
  const wa = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(
    `Hey! I saw the ${project.title} project on your website and I'd like to know more about it: the budget, timeline and how you worked on it. Could you share the details?`);
  const paras = String(project.summary).split(/\r?\n\s*\r?\n/).map((x) => `<p>${esc(x.trim())}</p>`).join('');

  // consecutive "half" images sit side by side; "full" images span the page
  const items = project.gallery || [];
  let gallery = '';
  for (let i = 0; i < items.length; i++) {
    const g = items[i];
    const fig = (x, ar) => `<figure class="wp-fig" style="--ar: ${ar}"><img src="${esc(x.image)}" alt="" /></figure>`;
    if (g.size === 'half' && items[i + 1] && items[i + 1].size === 'half') {
      gallery += `<div class="wp-pair">${fig(g, '900 / 760')}${fig(items[i + 1], '900 / 760')}</div>`; i++;
    } else gallery += fig(g, g.size === 'half' ? '900 / 760' : '1920 / 1100');
  }

  const others = projects.filter((x) => x.slug !== project.slug).slice(0, 6);
  const related = others.length ? `<section class="wp-related">
      <div class="wp-related__head"><h2>Related Work</h2>
        <div class="wp-related__nav">
          <button class="wp-arrow" data-dir="-1" aria-label="Previous">${back.replace('width="18" height="18"', 'width="20" height="20"')}</button>
          <button class="wp-arrow" data-dir="1" aria-label="Next">${next}</button>
        </div></div>
      <div class="wp-related__row">${others.map((x) => `<a href="${x.href}" class="wp-rel"><img src="${esc(x.cardImage)}" alt="" /><span>${esc(x.title)}</span></a>`).join('')}</div>
    </section>` : '';

  root.innerHTML = `
    <header class="wp-hero">
      <div class="wp-hero__media"><img src="${esc(project.coverImage)}" alt="${esc(project.title)}" /></div>
      <div class="wp-hero__shade"></div>
      <a class="wp-back" href="/#work">${back}<span>Go Back</span></a>
      <h1 class="wp-title"><span class="wp-title__line"><span>${esc(project.title.toUpperCase())}</span></span></h1>
    </header>
    <section class="wp-summary">
      <h2 class="wp-cat">${esc(project.heading || project.type)}</h2>
      <div class="wp-grid">
        <div class="wp-copy"><h3 class="wp-label">THE PROJECT SUMMARY :</h3>${paras}</div>
        <div class="wp-meta">
          ${project.segment ? `<div><h3 class="wp-label">SEGMENT :</h3><p>${esc(project.segment)}</p></div>` : ''}
          ${project.niche ? `<div><h3 class="wp-label">NICHE :</h3><p>${esc(project.niche)}</p></div>` : ''}
          <div class="wp-ask"><a class="wp-wa" href="${wa}" target="_blank" rel="noopener"><span>Want to know the budget?</span><b>Ask us on WhatsApp &rarr;</b></a></div>
        </div>
      </div>
    </section>
    <section class="wp-gallery">${gallery}</section>
    ${related}
    <div class="wp-rule"></div>`;
}

gsap.registerPlugin(ScrollTrigger);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Smooth scroll (Lenis), driven by the gsap ticker so ScrollTrigger stays in step ----
const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

if (!reduced) {
  // cover: image settles in, the title rises out of its line
  gsap.from('.wp-hero__media img', { scale: 1.18, duration: 2.2, ease: 'power3.out' });
  gsap.from('.wp-title__line > span', { yPercent: 110, duration: 1.3, ease: 'power4.out', delay: 0.25 });
  gsap.from('.wp-back', { opacity: 0, y: -10, duration: 0.9, ease: 'power3.out', delay: 0.6 });
  // cover parallax as you scroll away
  gsap.to('.wp-hero__media', { yPercent: 12, ease: 'none',
    scrollTrigger: { trigger: '.wp-hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.wp-title', { yPercent: -40, opacity: 0.0, ease: 'none',
    scrollTrigger: { trigger: '.wp-hero', start: 'top top', end: 'bottom 30%', scrub: true } });

  // summary text rises in
  gsap.from('.wp-cat, .wp-copy > *, .wp-meta > *', {
    y: 36, opacity: 0, duration: 1.1, ease: 'power3.out', stagger: 0.08,
    scrollTrigger: { trigger: '.wp-summary', start: 'top 80%' },
  });

  // gallery: each image rises in, and its picture drifts slightly inside the frame
  gsap.utils.toArray('.wp-fig').forEach((fig) => {
    gsap.from(fig, { y: 80, opacity: 0, duration: 1.2, ease: 'power3.out',
      scrollTrigger: { trigger: fig, start: 'top 90%' } });
    gsap.fromTo(fig.querySelector('img'), { scale: 1.12, yPercent: -4 }, { scale: 1, yPercent: 4, ease: 'none',
      scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  gsap.from('.wp-related__head, .wp-rel', { y: 40, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.1,
    scrollTrigger: { trigger: '.wp-related', start: 'top 85%' } });
}

// ---- Related work arrows ----
const row = document.querySelector('.wp-related__row');
if (row) document.querySelectorAll('.wp-arrow').forEach((b) => b.addEventListener('click', () => {
  const step = row.querySelector('.wp-rel').getBoundingClientRect().width + 16;
  row.scrollBy({ left: step * Number(b.dataset.dir), behavior: 'smooth' });
}));
// anchors that point at '#' do nothing
document.querySelectorAll('a[href="#"]').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));
