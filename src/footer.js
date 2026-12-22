import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);

/* Footer motion: the blueprint skyline draws itself as the footer scrolls in (scrubbed), the wordmark's letters rise
   out of their masks one by one, and the studio clock ticks. */
export function initFooter() {
  const ftr = document.getElementById('footer');
  if (!ftr) return;

  const tick = () => {
    const t = document.getElementById('ftrTime');
    if (t) t.textContent = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }).toUpperCase();
  };
  tick(); setInterval(tick, 20000);

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // the sketch is "drawn in": a soft wipe from left to right as it scrolls into view, with a slow settle upward
  gsap.fromTo('.ftr__art', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', ease: 'none',
    scrollTrigger: { trigger: '.ftr__art', start: 'top 92%', end: 'top 35%', scrub: 0.8 } });
  gsap.fromTo('.ftr__art img', { yPercent: 6, scale: 1.04 }, { yPercent: 0, scale: 1, ease: 'none',
    scrollTrigger: { trigger: '.ftr__art', start: 'top 92%', end: 'top 35%', scrub: 0.8 } });

  gsap.fromTo('.ftr__logo', { yPercent: 40, clipPath: 'inset(100% 0 0 0)' }, {
    yPercent: 0, clipPath: 'inset(0% 0 0 0)', duration: 1.1, ease: 'power4.out',
    scrollTrigger: { trigger: '.ftr__word', start: 'top 92%', once: true },
  });

  gsap.from('.ftr__top > *', {
    y: 36, opacity: 0, duration: 0.65, ease: 'power3.out', stagger: 0.08,
    scrollTrigger: { trigger: '.ftr__top', start: 'top 88%', once: true },
  });
}
