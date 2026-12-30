/* The four service cards keep their text; only their pictures come from the dashboard (Services > pictures). */
import { siteImages } from './data.js';

const cards = [...document.querySelectorAll('.sstack .scard')];
const photo = (i, key) => {
  const u = siteImages[key], box = cards[i] && cards[i].querySelector('.scard__img:not(.cmp)');
  if (!u || !box) return;
  box.innerHTML = '';
  const img = document.createElement('img'); img.src = u; img.alt = cards[i].querySelector('.scard__t').textContent; img.loading = 'lazy'; img.decoding = 'async';
  img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block'; box.appendChild(img);
};
photo(0, 'service-1'); photo(1, 'service-2'); photo(3, 'service-4');
for (const [layer, key] of [['.cmp__before', 'service-3-before'], ['.cmp__after', 'service-3-after']]) {
  const u = siteImages[key], el = document.querySelector('.sstack ' + layer);
  if (!u || !el) continue;
  const img = document.createElement('img'); img.src = u; img.alt = layer === '.cmp__before' ? 'Before' : 'After'; img.loading = 'lazy'; img.decoding = 'async'; el.replaceChildren(img); el.classList.add('has-photo');
}
