import gsap from 'gsap';

/* Small touches of "feel", taken from the motion tips list:
   - magnetic buttons: the button leans toward the cursor and springs back (follow-through, secondary action)
   - icon morphing: the theme icon spins and pops when the mode changes */
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initFeel() {
  if (fine && !reduced) {
    document.querySelectorAll('.enq__mail, .ftr__top-btn, .nav__theme, .nav__mail').forEach((el) => {
      const pull = 0.28;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        gsap.to(el, { '--mx': ((e.clientX - (r.left + r.width / 2)) * pull).toFixed(1) + 'px', '--my': ((e.clientY - (r.top + r.height / 2)) * pull).toFixed(1) + 'px', duration: 0.3, ease: 'power3.out', overwrite: 'auto' });
      });
      el.addEventListener('pointerleave', () => gsap.to(el, { '--mx': '0px', '--my': '0px', duration: 0.9, ease: 'elastic.out(1, 0.4)', overwrite: 'auto' }));
    });
  }
  const theme = document.getElementById('theme');
  if (theme && !reduced) theme.addEventListener('click', () => {
    gsap.fromTo(theme.querySelector('svg'), { rotate: -120, scale: 0.3, opacity: 0 }, { rotate: 0, scale: 1, opacity: 1, duration: 0.6, ease: 'back.out(2)' });
  });
}
