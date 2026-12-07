import gsap from 'gsap';
import './reviews.css';

// Placeholder client volumes — swap the copy for real testimonials.
const volumes = [
  {
    key: 'one', accent: '#ececec', on: '#111111', initials: 'AR', photo: '', cover: '#ffffff', img: '/reviews/cover-one.jpg',
    kicker: 'Client Review · I', title: 'Fashion<br>Wonder', subtitle: 'Reviewed by Anita &amp; Rahul S.', footer: 'Residential · Architecture',
    project: 'The Courtyard House', client: 'Anita & Rahul S.', role: 'Homeowners',
    quote: 'They listened before they drew a single line. Our home now moves with the day, and the courtyard is the one place we never want to leave.',
  },
  {
    key: 'two', accent: '#ececec', on: '#111111', initials: 'MK', photo: '', cover: '#ffffff', img: '/reviews/cover-two.jpg',
    kicker: 'Client Review · II', title: 'Studio<br>Residence', subtitle: 'Reviewed by Meera K.', footer: 'Interiors · Furniture · Light',
    project: 'Studio Residence', client: 'Meera K.', role: 'Homeowner',
    quote: 'Every material was chosen with intent. Guests notice the calm the moment they walk in.',
  },
  {
    key: 'three', accent: '#ececec', on: '#111111', initials: 'VS', photo: '', cover: '#ffffff', img: '/reviews/cover-three.jpg',
    kicker: 'Client Review · III', title: 'The Garden<br>Villa', subtitle: 'Reviewed by Vikram &amp; Sana D.', footer: 'Villa · Landscape · Craft',
    project: 'The Garden Villa', client: 'Vikram & Sana D.', role: 'Homeowners',
    quote: 'We asked for a villa that opens to the garden. The line between inside and out has quietly disappeared.',
  },
];

function markup() {
  const petals = '<i></i><i></i><i></i><i></i><i></i>';
  const books = volumes.map((v) => `
    <button class="book-card" type="button" data-book="${v.key}" aria-label="Open review: ${v.name}"
      style="--cover-color:${v.cover}; --cover:url('${v.img}');">
      <span class="book" aria-hidden="true">
        <span class="book-shadow"></span>
        <span class="book-back"></span>
        <span class="page-block"></span>
        <span class="page-fan"><i></i><i></i><i></i><i></i></span>
        <span class="front-cover">
          <span class="cover-face">
            <span class="cover-copy">
            <span class="cover-kicker">${v.kicker}</span>
            <span class="cover-title">${v.title}</span>
            <span class="cover-subtitle">${v.subtitle}</span>
            <span></span>
            <span class="cover-footer">${v.footer}</span>
          </span>
          </span>
          <span class="cover-inside" style="--accent:${v.accent}; --on:${v.on};">
            <span class="ph-frame"><span class="ph-photo">${v.photo ? `<img src="${v.photo}" alt="${v.client}">` : `<b>${v.initials}</b>`}</span></span>
          </span>
        </span>
        <span class="open-badge">Read</span>
      </span>
    </button>`).join('');

  return `
    <h2 class="hero-word" aria-hidden="true">Reviews</h2>
    <div class="gallery" role="group" aria-label="Customer reviews">${books}</div>

    <div class="detail-panel" id="rvPanel" aria-live="polite" aria-hidden="true" inert data-lenis-prevent>
      <div class="detail-photo" id="rvPhoto" aria-hidden="true"></div>
      <p class="detail-label" id="rvProject"></p>
      <h3 class="detail-title">Words from client</h3>
      <blockquote class="detail-quote" id="rvQuote"></blockquote>
      <p class="detail-name" id="rvName"></p>
      <p class="detail-role" id="rvRole"></p>
      <div class="detail-actions">
        <a class="pill language" href="#work">View our projects</a>
        <a class="pill" href="#enquiry">Share your feedback</a>
      </div>
    </div>

    <button class="close-button" id="rvClose" type="button" aria-label="Close review" tabindex="-1">×</button>
    <div class="toast" id="rvToast" role="status" aria-live="polite"></div>`;
}

export function initReviews({ lenis } = {}) {
  const root = document.getElementById('reviews');
  if (!root) return;
  root.className = 'reviews';
  root.dataset.mode = 'gallery';
  root.setAttribute('aria-label', 'Client reviews');
  root.innerHTML = markup();

  const $ = (s) => root.querySelector(s);
  const cards = [...root.querySelectorAll('.book-card')];
  const panel = $('#rvPanel'), closeBtn = $('#rvClose'), toast = $('#rvToast');
  const photoBox = $('#rvPhoto');
  const project = $('#rvProject'), quote = $('#rvQuote'), nameEl = $('#rvName'), role = $('#rvRole');
  const videos = [...root.querySelectorAll('.cover-motion')];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const byKey = Object.fromEntries(volumes.map((v) => [v.key, v]));

  let selected = null, inView = false, toastTimer = 0, frame = 0;
  let px = 0, py = 0, cx = -10000, cy = -10000;

  const showToast = (msg) => {
    clearTimeout(toastTimer);
    toast.textContent = msg;
    toast.dataset.show = 'true';
    toastTimer = setTimeout(() => { toast.dataset.show = 'false'; }, 1800);
  };

  // Cover videos load lazily, and only play while the section is on screen.
  function syncVideos() {
    videos.forEach((video) => {
      const card = video.closest('.book-card');
      const visible = root.dataset.mode === 'gallery' || card === selected;
      const play = inView && visible && !reduced.matches && !document.hidden;
      if (!play) { video.pause(); return; }
      if (!video.src) {
        video.src = video.dataset.src;
        video.addEventListener('loadeddata', () => { video.dataset.ready = 'true'; }, { once: true });
      }
      video.play()?.catch(() => {});
    });
  }

  new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (!inView) closeBook(); syncVideos(); }, { threshold: 0.05 }).observe(root);
  document.addEventListener('visibilitychange', syncVideos);
  reduced.addEventListener?.('change', syncVideos);

  function parallax() {
    frame = 0;
    if (reduced.matches || !inView) return;
    if (root.dataset.mode === 'detail' && selected) {
      const b = selected.getBoundingClientRect();
      const bx = b.left + b.width / 2, by = b.top + b.height / 2;
      const inside = cx >= 0 && cx <= innerWidth && cy >= 0 && cy <= innerHeight;
      const rx = cx < bx ? Math.max(bx, 1) : Math.max(innerWidth - bx, 1);
      const ry = cy < by ? Math.max(by, 1) : Math.max(innerHeight - by, 1);
      const vx = inside ? Math.max(-1, Math.min(1, (cx - bx) / rx)) : -5 / 16;
      const vy = inside ? Math.max(-1, Math.min(1, (cy - by) / ry)) : 0;
      selected.style.setProperty('--detail-yaw', `${vx * 5}deg`);
      selected.style.setProperty('--detail-pitch', `${vy * -3}deg`);
      return;
    }
    if (root.dataset.mode !== 'gallery') return;
    root.style.setProperty('--mx', `${px * 11}px`);
    root.style.setProperty('--my', `${py * 8}px`);
    cards.forEach((card, i) => {
      const depth = i === 1 ? 1 : 0.58;
      card.style.setProperty('--local-x', `${px * 15 * depth}px`);
      card.style.setProperty('--local-y', `${py * 9 * depth}px`);
    });
  }

  window.addEventListener('pointermove', (e) => {
    px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5;
    cx = e.clientX; cy = e.clientY;
    if (inView && !frame) frame = requestAnimationFrame(parallax);
  }, { passive: true });

  function openBook(card) {
    if (root.dataset.mode === 'detail') return;
    const v = byKey[card.dataset.book];
    if (!v) return;
    selected = card;
    card.style.setProperty('--detail-yaw', '-5deg');
    card.style.setProperty('--detail-pitch', '0deg');
    photoBox.innerHTML = v.photo ? `<img src="${v.photo}" alt="${v.client}">` : `<b>${v.initials}</b>`;   // phones: photo on top, review below
    if (innerWidth <= 900) lenis?.stop();
    project.textContent = v.project;
    quote.textContent = v.quote;
    // longer reviews step the type down so they always fit the page
    const n = v.quote.length;
    panel.style.setProperty('--qs', n > 260 ? .72 : n > 190 ? .84 : 1);
    nameEl.textContent = v.client;
    role.textContent = v.role;
    cards.forEach((c) => { c.classList.toggle('selected', c === card); c.tabIndex = -1; });
    root.dataset.mode = 'detail';
    syncVideos();
    panel.setAttribute('aria-hidden', 'false');
    panel.inert = false;
    closeBtn.tabIndex = 0;
    setTimeout(() => closeBtn.focus({ preventScroll: true }), reduced.matches ? 0 : 700);
  }

  function closeBook() {
    if (root.dataset.mode !== 'detail') return;
    root.dataset.mode = 'gallery';
    lenis?.start();
    syncVideos();
    panel.setAttribute('aria-hidden', 'true');
    panel.inert = true;
    closeBtn.tabIndex = -1;
    const last = selected;
    last?.style.setProperty('--detail-yaw', '-5deg');
    last?.style.setProperty('--detail-pitch', '0deg');
    setTimeout(() => {
      cards.forEach((c) => { c.classList.remove('selected'); c.tabIndex = 0; });
      selected = null;
      last?.focus({ preventScroll: true });
    }, reduced.matches ? 0 : 700);
  }

  // ---- intro: the books rise from the bottom edge, centre book first, then the sides ----
  const heading = $('.hero-word');
  if (!reduced.matches) {
    cards.forEach((c, i) => {
      c.classList.add('rv-rising');
      gsap.set(c, { '--rise': '108svh', '--rise-r': (i - 1) * 6 + 'deg' });
    });
    gsap.set(heading, { opacity: 0 });
    const introIO = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      introIO.disconnect();
      gsap.to(heading, { opacity: 1, duration: 1.8, delay: 0.6, ease: 'power2.out' });
      gsap.to(cards, {
        '--rise': '0svh', '--rise-r': '0deg', duration: 3.4, ease: 'power3.out',
        stagger: { each: 0.4, from: 'center' },
        onComplete: () => cards.forEach((c) => c.classList.remove('rv-rising')),
      });
    }, { threshold: innerWidth <= 900 ? 0.06 : 0.3 });
    introIO.observe(root);
  }

  cards.forEach((card) => {
    card.addEventListener('click', () => openBook(card));
    card.addEventListener('pointerenter', () => { card.dataset.hovered = 'true'; });
    card.addEventListener('pointerleave', () => { card.dataset.hovered = 'false'; });
  });
  closeBtn.addEventListener('click', closeBook);
  // In-page pill links: close the book, then glide with the site's smooth scroller.
  panel.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    closeBook();
    if (lenis) lenis.scrollTo(a.getAttribute('href')); else document.querySelector(a.getAttribute('href'))?.scrollIntoView({ behavior: 'smooth' });
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeBook(); });
}
