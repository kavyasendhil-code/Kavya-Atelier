/* Picture editor: rotate, mirror, crop. editImage(url) resolves with a new File (JPEG) or null if she cancels. */
const MAX = 4096;
const ICON = {
  l: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  r: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  h: '<path d="M12 3v18"/><path d="M8 7 3 17h5z"/><path d="m16 7 5 10h-5z"/>',
  v: '<path d="M3 12h18"/><path d="M7 8 17 3v5z" transform="translate(0 0)"/><path d="M7 16l10 5v-5z"/>',
};
const svg = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const RATIOS = [['Free', 0], ['1:1', 1], ['4:3', 4 / 3], ['3:2', 3 / 2], ['16:9', 16 / 9], ['3:4', 3 / 4]];

export function editImage(url) {
  return new Promise((resolve) => {
    const ov = document.createElement('div');
    ov.className = 'ied'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Edit picture');
    ov.innerHTML = `<div class="ied__box">
      <div class="ied__stage"><canvas></canvas><div class="ied__crop" hidden><i data-h="nw"></i><i data-h="ne"></i><i data-h="sw"></i><i data-h="se"></i></div><p class="ied__msg">Opening…</p></div>
      <div class="ied__tools">
        <div class="ied__row"><button type="button" data-t="l">${svg(ICON.l)}Rotate left</button><button type="button" data-t="r">${svg(ICON.r)}Rotate right</button><button type="button" data-t="h">${svg(ICON.h)}Mirror</button><button type="button" data-t="v">${svg(ICON.v)}Flip</button></div>
        <div class="ied__row"><span class="ied__lbl">Crop</span>${RATIOS.map(([n, r], i) => `<button type="button" class="chip ${i === 0 ? 'on' : ''}" data-r="${r}">${n}</button>`).join('')}</div>
        <p class="ied__hint">Drag the box to move it, drag a corner to resize it.</p>
      </div>
      <div class="ied__foot"><button type="button" class="btn btn--ghost" data-x="cancel">Cancel</button><button type="button" class="btn btn--ghost" data-x="reset">Reset</button><button type="button" class="btn" data-x="save" disabled>Save picture</button></div></div>`;
    document.body.appendChild(ov); document.body.style.overflow = 'hidden';
    const $ = (s) => ov.querySelector(s);
    const cv = $('canvas'), box = $('.ied__crop'), stage = $('.ied__stage'), msg = $('.ied__msg'), saveBtn = $('[data-x=save]');
    let work = null, orig = null, s = 1, ratio = 0, crop = null;
    const close = (v) => { document.removeEventListener('keydown', key); ov.remove(); document.body.style.overflow = ''; resolve(v); };
    const key = (e) => { if (e.key === 'Escape') close(null); };
    document.addEventListener('keydown', key);

    const clone = (c) => { const n = document.createElement('canvas'); n.width = c.width; n.height = c.height; n.getContext('2d').drawImage(c, 0, 0); return n; };
    function layout() {
      const maxW = Math.min(innerWidth * 0.9, 880), maxH = Math.max(180, innerHeight * 0.48);
      s = Math.min(maxW / work.width, maxH / work.height, 1.5);
      const dw = Math.round(work.width * s), dh = Math.round(work.height * s);
      cv.width = dw; cv.height = dh; cv.style.width = dw + 'px'; cv.style.height = dh + 'px';
      cv.getContext('2d').drawImage(work, 0, 0, dw, dh);
      stage.style.width = dw + 'px'; stage.style.height = dh + 'px'; paint();
    }
    function paint() {
      box.hidden = false;
      Object.assign(box.style, { left: crop.x * s + 'px', top: crop.y * s + 'px', width: crop.w * s + 'px', height: crop.h * s + 'px' });
    }
    const full = () => { crop = { x: 0, y: 0, w: work.width, h: work.height }; };
    function fitRatio() {
      if (!ratio) return;
      let w = work.width, h = w / ratio; if (h > work.height) { h = work.height; w = h * ratio; }
      crop = { x: (work.width - w) / 2, y: (work.height - h) / 2, w, h };
    }
    function transform(kind) {
      const w = work.width, h = work.height, n = document.createElement('canvas'), x = n.getContext('2d');
      if (kind === 'l' || kind === 'r') {
        n.width = h; n.height = w;
        if (kind === 'r') { x.translate(h, 0); x.rotate(Math.PI / 2); } else { x.translate(0, w); x.rotate(-Math.PI / 2); }
      } else {
        n.width = w; n.height = h;
        if (kind === 'h') { x.translate(w, 0); x.scale(-1, 1); } else { x.translate(0, h); x.scale(1, -1); }
      }
      x.drawImage(work, 0, 0); work = n; full(); fitRatio(); layout();
    }
    ov.addEventListener('click', (e) => {
      const t = e.target.closest('[data-t]'), r = e.target.closest('[data-r]'), x = e.target.closest('[data-x]');
      if (e.target === ov) return close(null);
      if (!work) return;
      if (t) transform(t.dataset.t);
      else if (r) { ratio = +r.dataset.r; ov.querySelectorAll('[data-r]').forEach((b) => b.classList.toggle('on', b === r)); if (ratio) fitRatio(); layout(); }
      else if (x) {
        if (x.dataset.x === 'cancel') close(null);
        else if (x.dataset.x === 'reset') { work = clone(orig); ratio = 0; ov.querySelectorAll('[data-r]').forEach((b, i) => b.classList.toggle('on', i === 0)); full(); layout(); }
        else save();
      }
    });

    /* dragging the crop box: body moves it, corners resize it */
    let drag = null;
    const pt = (e) => { const r = cv.getBoundingClientRect(); return { x: Math.min(Math.max((e.clientX - r.left) / s, 0), work.width), y: Math.min(Math.max((e.clientY - r.top) / s, 0), work.height) }; };
    box.addEventListener('pointerdown', (e) => {
      e.preventDefault(); const h = e.target.dataset.h; const p = pt(e);
      drag = h ? { h, ax: h.includes('w') ? crop.x + crop.w : crop.x, ay: h.includes('n') ? crop.y + crop.h : crop.y } : { move: true, ox: p.x - crop.x, oy: p.y - crop.y };
      try { box.setPointerCapture(e.pointerId); } catch {}
    });
    box.addEventListener('pointermove', (e) => {
      if (!drag) return; const p = pt(e), W = work.width, H = work.height, MIN = 24;
      if (drag.move) { crop.x = Math.min(Math.max(p.x - drag.ox, 0), W - crop.w); crop.y = Math.min(Math.max(p.y - drag.oy, 0), H - crop.h); }
      else {
        const dx = drag.h.includes('w') ? -1 : 1, dy = drag.h.includes('n') ? -1 : 1;
        let w = Math.max(MIN, Math.abs(p.x - drag.ax)), h = Math.max(MIN, Math.abs(p.y - drag.ay));
        const maxW = dx > 0 ? W - drag.ax : drag.ax, maxH = dy > 0 ? H - drag.ay : drag.ay;
        if (ratio) { if (w / h > ratio) h = w / ratio; else w = h * ratio; const k = Math.min(1, maxW / w, maxH / h); w *= k; h *= k; }
        else { w = Math.min(w, maxW); h = Math.min(h, maxH); }
        crop = { x: dx > 0 ? drag.ax : drag.ax - w, y: dy > 0 ? drag.ay : drag.ay - h, w, h };
      }
      paint();
    });
    const end = () => { drag = null; };
    box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);

    function save() {
      saveBtn.disabled = true; saveBtn.textContent = 'Saving…';
      const o = document.createElement('canvas'); o.width = Math.round(crop.w); o.height = Math.round(crop.h);
      const x = o.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, o.width, o.height);
      x.drawImage(work, crop.x, crop.y, crop.w, crop.h, 0, 0, o.width, o.height);
      o.toBlob((b) => close(b ? new File([b], 'edited-' + Date.now() + '.jpg', { type: 'image/jpeg' }) : null), 'image/jpeg', 0.92);
    }

    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => {
      const k = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
      orig = document.createElement('canvas'); orig.width = Math.round(img.naturalWidth * k); orig.height = Math.round(img.naturalHeight * k);
      orig.getContext('2d').drawImage(img, 0, 0, orig.width, orig.height);
      work = clone(orig); full(); msg.remove(); saveBtn.disabled = false; layout();
    };
    img.onerror = () => { msg.textContent = 'This picture could not be opened for editing.'; };
    img.src = url;
    ov.querySelector('[data-x=cancel]').focus();
  });
}
