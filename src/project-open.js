// Invisible page change (phones and tablets), home page side.
// Tapping a project grows its picture to the full screen, and the project page opens with that same picture already in place (public/handoff.js).
// Scrolling past the end of a project comes back here, to the same project in the list.
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const PHONE = '(max-width: 1023px)';
const put = (d) => { try { sessionStorage.setItem('ka-handoff', JSON.stringify({ ...d, t: Date.now() })); sessionStorage.setItem('ka-opened', d.slug); return true; } catch { return false; } };

export function initProjectOpen({ lenis, track, projects, steps, reduced }) {
  const cards = [...track.querySelectorAll('.card')];
  let overlay = null, from = null;
  const grow = (box, back) => {
    const a = { left: box.left + 'px', top: box.top + 'px', width: box.width + 'px', height: box.height + 'px' };
    const h = Math.max(520, cards[0].offsetHeight), b = { left: '0px', top: -0.06 * h + 'px', width: innerWidth + 'px', height: 1.12 * h + 'px' };
    return [back ? [b, a] : [a, b], { duration: back ? 450 : 620, easing: 'cubic-bezier(.65, 0, .2, 1)', fill: 'forwards' }];
  };

  cards.forEach((card, i) => {
    const link = card.querySelector('.card__link'), img = card.querySelector('.card__img img'), p = projects[i];
    link.addEventListener('touchstart', () => {   // fetch the page while the finger is still down
      if (link.dataset.warm || !matchMedia(PHONE).matches) return;
      link.dataset.warm = '1'; const l = document.createElement('link'); l.rel = 'prefetch'; l.href = link.href; document.head.append(l);
    }, { passive: true });
    link.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (reduced || !matchMedia(PHONE).matches || !img || !img.complete || !img.naturalWidth) return;   // plain link
      e.preventDefault(); if (overlay) return;
      lenis.stop();
      from = card.querySelector('.card__img').getBoundingClientRect();
      overlay = document.createElement('div');
      overlay.style.cssText = 'position:fixed;inset:0;z-index:99998;overflow:hidden;touch-action:none';
      const pic = img.cloneNode(); pic.removeAttribute('loading'); pic.style.cssText = 'position:absolute;max-width:none;object-fit:cover;transform:none';
      const shade = document.createElement('div'); shade.style.cssText = 'position:absolute;inset:0;background:linear-gradient(to bottom,rgba(0,0,0,.28),transparent 28%,transparent 55%,rgba(0,0,0,.5))';
      overlay.append(pic, shade); document.body.append(overlay);
      shade.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 620, fill: 'forwards' });
      pic.animate(...grow(from)).finished.then(() => { put({ kind: 'open', slug: p.slug, src: img.currentSrc || img.src, bg: getComputedStyle(card).getPropertyValue('--bg').trim() }); location.href = link.href; });
    });
  });

  // the browser kept this page alive and came back to it: put the list back the way it was
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    let closing = false; try { closing = !!sessionStorage.getItem('ka-handoff'); sessionStorage.removeItem('ka-handoff'); } catch { /* blocked */ }
    lenis.start();
    if (!overlay) return;
    const o = overlay; overlay = null;
    if (closing) { o.remove(); return; }          // the end of the project page already looked exactly like this card
    o.lastChild.remove(); o.firstChild.animate(...grow(from, true)).finished.then(() => o.remove());   // Back button: the picture shrinks into its card
  });

  // freshly loaded after closing a project: stand on that project, then take the cover away
  const h = window.kaHandoff;
  if (h && h.kind === 'back') {
    const loaded = new Promise((r) => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })));
    Promise.race([loaded, new Promise((r) => setTimeout(r, 2500))]).then(() => document.fonts.ready).then(() => {
      ScrollTrigger.refresh();
      const i = Math.max(0, projects.findIndex((x) => x.slug === h.slug)), top = track.getBoundingClientRect().top + scrollY;
      lenis.resize(); lenis.scrollTo(top + (i + 0.05) * steps(), { immediate: true, force: true });
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { h.done(); history.scrollRestoration = 'auto'; }, 60)));
    });
  }
}
