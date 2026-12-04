import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import './work-page.css';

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
document.querySelectorAll('.wp-arrow').forEach((b) => b.addEventListener('click', () => {
  const step = row.querySelector('.wp-rel').getBoundingClientRect().width + 16;
  row.scrollBy({ left: step * Number(b.dataset.dir), behavior: 'smooth' });
}));
// anchors that point at '#' do nothing
document.querySelectorAll('a[href="#"]').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));
