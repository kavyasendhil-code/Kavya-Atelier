import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './compare.css';

/* Before/after picture: the dividing line follows the pointer (or a finger, or the arrow keys). Used by Services and the project pages. */
export function initCompare(cmp) {
  const range = cmp.querySelector('.cmp__range');
  const state = { p: 50 };
  const set = (p) => { state.p = Math.min(100, Math.max(0, p)); cmp.style.setProperty('--pos', state.p + '%'); range.value = String(Math.round(state.p)); };
  const fromEvent = (e) => { const r = cmp.getBoundingClientRect(); set(((e.clientX - r.left) / r.width) * 100); };
  let dragging = false, tween = null;
  const stop = () => { if (tween) { tween.kill(); tween = null; } };
  cmp.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || dragging) { stop(); fromEvent(e); } });
  cmp.addEventListener('pointerdown', (e) => { dragging = true; stop(); cmp.setPointerCapture(e.pointerId); fromEvent(e); });
  cmp.addEventListener('pointerup', () => { dragging = false; });
  cmp.addEventListener('pointercancel', () => { dragging = false; });
  range.addEventListener('input', () => { stop(); set(parseFloat(range.value)); });
  addEventListener('keydown', (e) => {
    if (e.target === range || !cmp.matches(':hover')) return;   // when the slider itself has focus the browser already moves it
    if (e.key === 'ArrowLeft') set(state.p - 5); else if (e.key === 'ArrowRight') set(state.p + 5);
  });
  // a small sweep the first time it scrolls into view, so people see it is interactive
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    ScrollTrigger.create({ trigger: cmp, start: 'top 75%', once: true, onEnter: () => {
      const to = (p, duration) => ({ p, duration, ease: 'power2.inOut', onUpdate: () => set(state.p) });
      tween = gsap.timeline({ onComplete: stop }).to(state, to(82, 0.9)).to(state, to(18, 1.3)).to(state, to(50, 0.8));
    } });
  }
  set(50);
}
