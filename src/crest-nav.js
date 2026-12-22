/**
 * Crest: liquid tab-bar navigation, ported from the React component to plain JS.
 * The marker is a body of liquid along the bar's bottom edge. Pick a tab and the crest runs to it, rears up
 * under the icon, pinches off a bead, and the bead floods the icon from underneath.
 *
 *   rest -> travel (spring) -> pinch (90ms) -> fly (100ms) -> flood (200ms) -> rest
 *
 * One rAF loop owns x/v (travel spring), h (height spring) and spike (pinch ramp); the SVG path is rebuilt every frame.
 */
export const NAV_ITEMS = [
  { label: 'Home', href: '#hero' },
  { label: 'Services', href: '#services' },
  { label: 'Projects', href: '#work' },
  { label: 'Process', href: '#process' },
  { label: 'About', href: '/about.html' },
  { label: 'Reviews', href: '#reviews' },
  { label: 'Enquiry', href: '#enquiry' },
];

/* Liquid geometry, as ratios of the item pitch (how far the crest travels) so the mound keeps one shape at any size. */
const K = { hillH: 0.206, hillW: 0.35, bead: 0.052, spike: 0.1, flat: 0.32, lead: 0.5, trail: 0.85 };
const SPRING_K = 260, SPRING_C = 28, V_MAX = 900;   // travel spring + speed that lean is measured against
const H_K = 520, H_C = 32;                           // stiffer height spring: the mound slumps when the bead leaves
const T_PINCH = 0.09, T_FLY = 0.1;
const SEGMENTS = 44, TIP = 0.3;

const clamp = (n, lo, hi) => (n < lo ? lo : n > hi ? hi : n);
const outCubic = (u) => 1 - Math.pow(1 - u, 3);
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const SVGNS = 'http://www.w3.org/2000/svg';

/* One closed path: up the leading flank, over the crest, down the trailing flank, back along the bottom edge. */
function crestPath(H, cx, h, hwL, hwR, spike) {
  let d = `M${(cx - hwL).toFixed(2)} ${H.toFixed(2)}`;
  for (let i = 0; i <= SEGMENTS; i++) {
    const s = -1 + (2 * i) / SEGMENTS;
    const x = cx + (s < 0 ? s * hwL : s * hwR);
    const mound = 0.5 * (1 + Math.cos(Math.PI * s));
    const tip = spike > 0 ? Math.pow(Math.max(0, 1 - Math.abs(s) / TIP), 2) : 0;
    d += `L${x.toFixed(2)} ${(H - h * mound - spike * tip).toFixed(2)}`;
  }
  return d + `L${(cx + hwR).toFixed(2)} ${H.toFixed(2)}Z`;
}

export function initCrest(bar, items = NAV_ITEMS, { start = 0 } = {}) {
  // ---- build the markup ----
  bar.classList.add('ct-bar');
  bar.innerHTML = `
    <div class="ct-liquid" aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false"><path d=""></path><circle cx="0" cy="0" r="0"></circle></svg>
    </div>
    <ul class="ct-items"></ul>`;
  const svg = bar.querySelector('.ct-liquid svg');
  const body = svg.querySelector('path');
  const bead = svg.querySelector('circle');
  const list = bar.querySelector('.ct-items');
  const links = [], icons = [];
  items.forEach((it, i) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.className = 'ct-item'; a.href = it.href; a.title = it.label; a.dataset.on = '0';
    const ic = document.createElement('span'); ic.className = 'ct-ic';
    const glyph = document.createElement('span'); glyph.className = 'ct-glyph'; glyph.setAttribute('aria-hidden', 'true');
    const line = document.createElement('span'); line.className = 'ct-line'; line.textContent = it.label;
    const solid = document.createElement('span'); solid.className = 'ct-solid'; solid.textContent = it.label;
    glyph.append(line, solid); ic.append(glyph);
    const sr = document.createElement('span'); sr.className = 'ct-sr'; sr.textContent = it.label;
    a.append(ic, sr); li.append(a); list.append(li);
    links.push(a); icons.push(ic);
    a.addEventListener('click', () => select(i, true));
    a.addEventListener('keydown', (e) => {
      const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!dir) return;
      e.preventDefault();
      links[(i + dir + items.length) % items.length].focus();
    });
  });

  // ---- simulation state (runs outside the DOM) ----
  const s = { W: 0, H: 0, hillH: 0, hillW: 0, beadR: 0, spikeH: 0, spots: [], active: clamp(start, 0, items.length - 1),
    x: 0, v: 0, h: 0, hv: 0, spike: 0, phase: 'rest', t0: 0, entryY: 0, beadFrom: 0, bx: 0, by: 0, br: 0, raf: 0, last: 0 };

  const setFlooded = (i) => links.forEach((a, k) => { a.dataset.on = k === i ? '1' : '0'; });
  const markActive = (i) => links.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));

  const draw = () => {
    if (!s.W) return;
    const leanN = clamp(s.v / V_MAX, -1, 1), mag = Math.abs(leanN);
    const front = s.hillW * (1 - K.lead * mag), back = s.hillW * (1 + K.trail * mag);   // speed steepens the front, stretches the tail
    const hwL = leanN >= 0 ? back : front, hwR = leanN >= 0 ? front : back;
    body.setAttribute('d', crestPath(s.H, s.x, s.h, hwL, hwR, s.spike));
    bead.setAttribute('cx', s.bx.toFixed(2)); bead.setAttribute('cy', s.by.toFixed(2)); bead.setAttribute('r', s.br.toFixed(2));
  };

  const measure = () => {
    const b = bar.getBoundingClientRect();
    if (!b.width) return false;
    if (b.width === s.W && b.height === s.H && s.spots.length === items.length) return false;
    s.W = b.width; s.H = b.height;
    svg.setAttribute('viewBox', `0 0 ${s.W.toFixed(2)} ${s.H.toFixed(2)}`);
    s.spots = items.map((_, i) => {
      const r = links[i].getBoundingClientRect(), ir = icons[i].getBoundingClientRect();
      return { x: r.left + r.width / 2 - b.left, entry: ir.bottom - b.top };
    });
    const pitch = links.reduce((n, l) => n + l.getBoundingClientRect().width, 0) / links.length;   // items are text now, so widths differ
    s.hillH = pitch * K.hillH; s.hillW = pitch * K.hillW; s.beadR = pitch * K.bead; s.spikeH = pitch * K.spike;
    const room = s.spots[0] ? s.spots[0].entry : 0;
    if (s.hillH > (s.H - room) * 0.62) s.hillH = (s.H - room) * 0.62;   // the crest must fit under the icon it feeds
    return true;
  };

  const step = (now) => {
    s.raf = 0;
    const target = s.spots[s.active];
    if (!target) return;
    const dt = Math.min(0.05, (now - s.last) / 1000 || 0.016);
    s.last = now;

    let rem = dt;                                                  // travel: damped spring in sub-steps
    while (rem > 0) { const d = Math.min(1 / 240, rem); s.v += (SPRING_K * (target.x - s.x) - SPRING_C * s.v) * d; s.x += s.v * d; rem -= d; }
    const hTarget = s.hillH * (1 - K.flat * clamp(Math.abs(s.v) / V_MAX, 0, 1));   // speed flattens the mound
    rem = dt;
    while (rem > 0) { const d = Math.min(1 / 240, rem); s.hv += (H_K * (hTarget - s.h) - H_C * s.hv) * d; s.h += s.hv * d; rem -= d; }

    const t = now / 1000;
    if (s.phase === 'travel') {
      const settled = Math.abs(target.x - s.x) < s.hillW * 0.14 && Math.abs(s.v) < V_MAX * 0.16;
      if (settled || t - s.t0 > 0.7) { s.phase = 'pinch'; s.t0 = t; }
    }
    if (s.phase === 'pinch') {
      const u = clamp((t - s.t0) / T_PINCH, 0, 1);
      s.spike = s.spikeH * outCubic(u); s.br = s.beadR * u; s.bx = s.x; s.by = s.H - s.h - s.spike - s.br * 0.35;
      if (u >= 1) { s.phase = 'fly'; s.t0 = t; s.beadFrom = s.by; s.hv -= s.hillH * 6; }   // the crest slumps as the bead leaves
    } else if (s.phase === 'fly') {
      const u = clamp((t - s.t0) / T_FLY, 0, 1);
      s.spike = s.spikeH * (1 - outCubic(u)); s.bx = s.x; s.by = s.beadFrom + (s.entryY - s.beadFrom) * outCubic(u);
      s.br = s.beadR * (1 - clamp((u - 0.66) / 0.34, 0, 1));
      if (u >= 1) { s.phase = 'rest'; s.spike = 0; s.br = 0; setFlooded(s.active); }   // the bead arrived: the icon floods
    } else if (s.phase !== 'travel') { s.spike = 0; s.br = 0; }

    draw();
    const asleep = s.phase === 'rest' && Math.abs(target.x - s.x) < 0.05 && Math.abs(s.v) < 0.5 && Math.abs(hTarget - s.h) < 0.05 && Math.abs(s.hv) < 0.5;
    if (asleep) { s.x = target.x; s.v = 0; s.h = hTarget; s.hv = 0; draw(); }
    else s.raf = requestAnimationFrame(step);
  };
  const wake = () => { if (s.raf) return; s.last = performance.now(); s.raf = requestAnimationFrame(step); };

  const settle = () => {
    const spot = s.spots[s.active];
    if (!spot) return;
    s.x = spot.x; s.v = 0; s.h = s.hillH; s.hv = 0; s.spike = 0; s.br = 0; s.phase = 'rest'; s.entryY = spot.entry;
    draw();
  };

  // user = true when the tab was clicked; false when the page scroll moved us (no bob on a repeat)
  function select(i, user = false) {
    if (i < 0 || i >= items.length || !s.spots.length) return;
    if (i === s.active) {
      if (user && s.phase === 'rest' && !reducedMotion()) { s.hv += s.hillH * 5; wake(); }   // re-pick: the crest takes the tap as a knock
      return;
    }
    s.active = i; s.entryY = s.spots[i].entry;
    markActive(i);
    if (reducedMotion()) { settle(); setFlooded(i); return; }
    setFlooded(-1);                                   // the old icon drains the instant the choice is made
    s.phase = 'travel'; s.t0 = performance.now() / 1000; s.spike = 0; s.br = 0;
    wake();
  }

  // ---- first paint, resize ----
  measure(); settle();
  markActive(s.active); setFlooded(s.active);
  const ro = new ResizeObserver(() => { if (measure()) settle(); });
  ro.observe(bar);
  requestAnimationFrame(() => requestAnimationFrame(() => bar.classList.add('ct-boot')));   // transitions stay off until after first paint

  return { sync: (i) => select(i, false), select: (i) => select(i, true) };
}
