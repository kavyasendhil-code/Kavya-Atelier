import './mail-link.js';
import gsap from 'gsap';
import { trackWhatsApp } from './lead.js';
trackWhatsApp(() => document.title.replace(/ — Kavya Atelier.*/, ''));
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { projects } from './projects.js';
import { initCompare } from './compare.js';
import { cardColour } from './card-colour.js';
import './work-page.css';

// Studio WhatsApp number: country code + number, digits only
const WHATSAPP_NUMBER = '916385159722';

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const slug = new URLSearchParams(location.search).get('p');
const project = projects.find((x) => x.slug === slug && x.hasPage);
const root = document.getElementById('wp');


// video link -> embeddable player (YouTube, Vimeo, or a direct .mp4/.webm file)
function videoHtml(url) {
  const u = String(url || '').trim();
  if (!u) return '';
  let m = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  if (m) return `<div class="wp-video__frame"><iframe src="https://www.youtube-nocookie.com/embed/${m[1]}" title="Process video" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>`;
  m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (m) return `<div class="wp-video__frame"><iframe src="https://player.vimeo.com/video/${m[1]}" title="Process video" allow="fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
  if (/\.(mp4|webm|mov)(\?|$)/i.test(u)) return `<div class="wp-video__frame"><video src="${esc(u)}" controls playsinline preload="metadata"></video></div>`;
  return '';
}

// a picture entry may be a plain path or an {image} object
const pic = (x) => (typeof x === 'string' ? x : x && x.image) || '';
const dims = (src) => new Promise((res) => {
  const i = new Image(); const t = setTimeout(() => res(1.5), 4000);
  i.onload = () => { clearTimeout(t); res(i.naturalWidth && i.naturalHeight ? i.naturalWidth / i.naturalHeight : 1.5); };
  i.onerror = () => { clearTimeout(t); res(1.5); }; i.src = src;
});

const back = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const next = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

(async () => {
const headTag = (tag, attrs) => { const e = document.createElement(tag); for (const k in attrs) e.setAttribute(k, attrs[k]); document.head.append(e); };
if (!project) {
  headTag('meta', { name: 'robots', content: 'noindex' });   // Google should not list a page for a project that no longer exists
  root.innerHTML = `<header class="wp-hero"><a class="wp-back" href="/work.html">${back}<span>Go Back</span></a>
    <h1 class="wp-title"><span class="wp-title__line"><span>NOT FOUND</span></span></h1></header>`;
} else {
  document.title = `${project.title} — Kavya Atelier`;
  headTag('link', { rel: 'canonical', href: `https://kavyaatelier.com/project.html?p=${encodeURIComponent(project.slug)}` });
  const md = document.querySelector('meta[name=description]'); if (md && project.summary) md.content = String(project.summary).replace(/\s+/g, ' ').slice(0, 155);
  const wa = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(
    `Hey! I saw the ${project.title} project on your website and I'd like to know more about it: the budget, timeline and how you worked on it. Could you share the details?`);
  const paras = String(project.summary || '').split(/\r?\n\s*\r?\n/).filter((x) => x.trim()).map((x) => `<p>${esc(x.trim())}</p>`).join('');

  // layout comes from each picture's shape: wide pictures run full width, tall or square ones sit two side by side
  // A picture can be a plain path (layout decided automatically) or { src, size: 'full' | 'half' } chosen by Kavya in the dashboard.
  const items = (Array.isArray(project.gallery) ? project.gallery : []).map((g) => (typeof g === 'string' ? { src: g } : { src: g && (g.src || g.image), size: g && g.size })).filter((g) => g.src && pic(g.src));
  const shots = items.map((g) => pic(g.src));
  const ratios = await Promise.all(shots.map(dims));
  const choice = items.map((g) => g.size);
  const isHalf = (i) => (choice[i] ? choice[i] === 'half' : ratios[i] < 1.25);
  const fig = (src, ar) => `<figure class="wp-fig" style="--ar: ${ar}"><img src="${esc(src)}" alt="" loading="lazy" decoding="async" /></figure>`;
  // before/after slider: shown once both pictures are there (the sample projects show empty boxes in its place).
  // baAfter = how many gallery pictures come before it: '0' puts it first, empty puts it after all of them. It never splits a side-by-side pair.
  const ba = [project.beforeImage, project.afterImage].map((x) => String(pic(x) || ''));
  let compare = '';
  if ((ba[0] && ba[1]) || project.sample) {
    const ar = ba[1] ? await dims(ba[1]) : 1.6, layer = (src, name) => (src ? `<img src="${esc(src)}" alt="${name}" loading="lazy" decoding="async" draggable="false" />` : '');
    compare = `<div class="wp-ba"><div class="cmp" role="group" aria-label="Before and after comparison" style="--ar: ${Math.min(1.9, Math.max(1.33, ar)).toFixed(3)}; --ar-m: ${Math.min(1.9, Math.max(0.8, ar)).toFixed(3)}">
      <div class="cmp__layer cmp__after">${layer(ba[1], 'After')}</div><div class="cmp__layer cmp__before${ba[0] ? ' has-photo' : ''}">${layer(ba[0], 'Before')}</div>
      <b class="cmp__tag cmp__tag--b">Before</b><b class="cmp__tag cmp__tag--a">After</b><i class="cmp__line" aria-hidden="true"><em></em></i>
      <input class="cmp__range" type="range" min="0" max="100" value="50" aria-label="Slide to compare before and after" /></div></div>`;
  }
  const baAt = /^\d+$/.test(String(project.baAfter ?? '')) ? Number(project.baAfter) : Infinity;
  let gallery = '';
  for (let i = 0; i < shots.length; i++) {
    if (compare && i >= baAt) { gallery += compare; compare = ''; }
    if (isHalf(i) && i + 1 < shots.length && isHalf(i + 1)) {
      gallery += `<div class="wp-pair">${fig(shots[i], '900 / 760')}${fig(shots[i + 1], '900 / 760')}</div>`; i++;
    } else gallery += fig(shots[i], Math.min(1.9, Math.max(1.33, ratios[i])).toFixed(3));
  }
  gallery += compare;

  // photos of the team at the site: an endless strip
  const site = [].concat(project.siteImages || []).map(pic).filter(Boolean);
  let strip = '';
  if (site.length) {
    let half = site.slice(); while (half.length < 6) half = half.concat(site);
    const tiles = half.map((src) => `<figure class="wp-site__tile"><img src="${esc(src)}" alt="" loading="lazy" draggable="false" /></figure>`).join('');
    strip = `<section class="wp-site"><h2 class="wp-h2">On site</h2><div class="wp-site__row"><div class="wp-site__track" style="--dur:${Math.max(30, half.length * 7)}s">${tiles}${tiles}</div></div></section>`;
  }

  // client review
  const review = project.reviewQuote ? `<section class="wp-review"><div class="wp-review__card">
      ${project.reviewPhoto ? `<figure class="wp-review__photo"><img src="${esc(project.reviewPhoto)}" alt="" loading="lazy" /></figure>` : ''}
      <div class="wp-review__text"><h2 class="wp-label">WORDS FROM THE CLIENT</h2>
        <blockquote>${String(project.reviewQuote).split(/\r?\n\s*\r?\n/).map((x) => `<p>${esc(x.trim())}</p>`).join('')}</blockquote>
        <p class="wp-review__name">${esc(project.reviewName || '')}</p><p class="wp-review__role">${esc(project.reviewRole || '')}</p></div>
    </div></section>` : '';

  // process video
  const vids = [...[].concat(project.videos || []).map((x) => (typeof x === 'string' ? x : x && x.url)), project.videoUrl].map(videoHtml).filter(Boolean);
  const video = vids.length ? `<section class="wp-video"><h2 class="wp-h2">The process</h2>${vids.join('')}</section>` : '';   // nothing to show: no empty box

  const others = projects.filter((x) => x.slug !== project.slug).slice(0, 6);
  const related = others.length ? `<section class="wp-related">
      <div class="wp-related__head"><h2>Related Work</h2>
        <div class="wp-related__nav">
          <button class="wp-arrow" data-dir="-1" aria-label="Previous">${back.replace('width="18" height="18"', 'width="20" height="20"')}</button>
          <button class="wp-arrow" data-dir="1" aria-label="Next">${next}</button>
        </div></div>
      <div class="wp-related__row">${others.map((x) => `<a href="${x.href}" class="wp-rel"><img src="${esc(x.cardImage || '')}" alt="" loading="lazy" decoding="async" /><span>${esc(x.title)}</span></a>`).join('')}</div>
    </section>` : '';

  root.innerHTML = `
    <header class="wp-hero">
      <div class="wp-hero__media">${project.coverImage || project.cardImage ? `<img src="${esc(project.coverImage || project.cardImage)}" alt="${esc(project.title)}" fetchpriority="high" decoding="async" />` : ''}</div>
      <div class="wp-hero__shade"></div>
      <a class="wp-back" href="/work.html">${back}<span>Go Back</span></a>
      <h1 class="wp-title"><span class="wp-title__line"><span>${esc(project.title)}</span></span></h1>
    </header>
    <section class="wp-summary">
      ${(project.heading || project.type) ? `<h2 class="wp-cat">${esc(project.heading || project.type)}</h2>` : ''}
      <!-- fixed format for every project: overview left, details right; anything not filled in shows a dash -->
      <div class="wp-grid">
        <div class="wp-copy"><h3 class="wp-label">PROJECT OVERVIEW :</h3>${paras || '<p>—</p>'}</div>
        <div class="wp-meta">
          <div><h3 class="wp-label">PROJECT TYPE :</h3><p>${esc(project.segment || '—')}</p></div>
          <div><h3 class="wp-label">LOCATION :</h3><p>${esc(project.location || '—')}</p></div>
          <div class="wp-ask"><a class="wp-wa" href="${wa}" target="_blank" rel="noopener"><span>Want to know the budget?</span><b>Ask us on WhatsApp &rarr;</b></a></div>
        </div>
      </div>
    </section>
    ${gallery ? `<section class="wp-gallery">${gallery}</section>` : ''}
    ${strip}
    ${review}
    ${video}
    ${related}
    <div class="wp-rule"></div>
    ${project.cardImage ? `<section class="wp-close" aria-hidden="true"><p class="wp-close__hint">Keep scrolling to go back to projects<i></i></p>
      <div class="wp-close__card"><div class="wp-close__img"><img src="${esc(project.cardImage)}" alt="" decoding="async" /></div>
        <div class="wp-close__foot"><div class="wp-close__meta"><span class="wp-close__pill">${esc(project.year || '')}</span><span>${esc(project.category || '')}</span><span>${esc(project.type || '')}</span></div>
          <p class="wp-close__name">${esc(project.title)}</p>
          <span class="wp-close__arrow"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg></span></div></div></section>` : ''}`;
}

gsap.registerPlugin(ScrollTrigger);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Smooth scroll (Lenis), driven by the gsap ticker so ScrollTrigger stays in step ----
const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

// arrived from a project picture on the home page: that picture is already on screen (public/handoff.js), so swap to the real one without a flicker
const handoff = window.kaHandoff;
if (handoff) {
  const img = document.querySelector('.wp-hero__media img');
  if (img) await Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 2500))]);
  handoff.done(!img || img.src !== handoff.src);
}

if (!reduced) {
  // cover: image settles in, the title rises out of its line
  if (!handoff) gsap.from('.wp-hero__media img', { scale: 1.18, duration: 2.2, ease: 'power3.out' });
  gsap.from('.wp-title__line > span', { yPercent: 110, duration: 1.3, ease: 'power4.out', delay: 0.25 });
  gsap.from('.wp-back', { opacity: 0, y: -10, duration: 0.9, ease: 'power3.out', delay: 0.6 });
  // cover parallax as you scroll away
  gsap.to('.wp-hero__media', { yPercent: 12, ease: 'none',
    scrollTrigger: { trigger: '.wp-hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.wp-title', { yPercent: -40, opacity: 0.0, ease: 'none',
    scrollTrigger: { trigger: '.wp-hero', start: 'top top', end: 'bottom 30%', scrub: true } });

  // summary text rises in
  gsap.from('.wp-cat, .wp-copy > *, .wp-meta > *', {
    y: 36, opacity: 0, duration: 0.65, ease: 'power3.out', stagger: 0.06,
    scrollTrigger: { trigger: '.wp-summary', start: 'top 80%' },
  });

  // gallery: each image rises in, and its picture drifts slightly inside the frame
  gsap.utils.toArray('.wp-fig').forEach((fig) => {
    gsap.from(fig, { y: 80, opacity: 0, duration: 0.7, ease: 'power3.out',
      scrollTrigger: { trigger: fig, start: 'top 90%' } });
    gsap.fromTo(fig.querySelector('img'), { scale: 1.12, yPercent: -4 }, { scale: 1, yPercent: 4, ease: 'none',
      scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  gsap.from('.wp-related__head, .wp-rel', { y: 40, opacity: 0, duration: 0.6, ease: 'power3.out', stagger: 0.07,
    scrollTrigger: { trigger: '.wp-related', start: 'top 85%' } });
}

document.querySelectorAll('.cmp').forEach(initCompare);

// ---- Phones: keep scrolling past the end and you are back in the project list, on this same project (see public/handoff.js) ----
const close = document.querySelector('.wp-close');
if (close && reduced) close.remove();
else if (close) {
  const look = { bg: '#ffffff', fg: '#111111' };
  cardColour(project.cardImage).then((c) => { Object.assign(look, c || {}); close.style.setProperty('--bg', look.bg); close.style.setProperty('--fg', look.fg); });
  let moved = false, gone = false;   // only a real scroll by the visitor closes the page, never the browser restoring an old position
  ['touchmove', 'wheel'].forEach((n) => addEventListener(n, () => { moved = true; check(); }, { passive: true }));
  addEventListener('pageshow', (e) => { if (e.persisted) { moved = gone = false; lenis.start(); scrollTo(0, 0); } });
  const check = () => {
    if (gone || !moved || !close.offsetHeight || close.getBoundingClientRect().bottom > innerHeight + 3) return;
    gone = true; lenis.stop();
    let fromHome = false;
    try {
      sessionStorage.setItem('ka-handoff', JSON.stringify({ kind: 'back', slug: project.slug, src: close.querySelector('img').src, ...look, title: project.title, year: project.year, category: project.category, type: project.type, t: Date.now() }));
      fromHome = sessionStorage.getItem('ka-opened') === project.slug && /^\/(index\.html)?$/.test(new URL(document.referrer).pathname) && new URL(document.referrer).origin === location.origin;
      sessionStorage.removeItem('ka-opened');
    } catch { /* storage blocked or no referrer */ }
    if (fromHome) history.back(); else location.replace('/#work');
  };
  addEventListener('scroll', check, { passive: true });
}

// ---- Related work arrows ----
const row = document.querySelector('.wp-related__row');
if (row) document.querySelectorAll('.wp-arrow').forEach((b) => b.addEventListener('click', () => {
  const step = row.querySelector('.wp-rel').getBoundingClientRect().width + 16;
  row.scrollBy({ left: step * Number(b.dataset.dir), behavior: 'smooth' });
}));
// anchors that point at '#' do nothing
document.querySelectorAll('a[href="#"]').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));

})();
