/* Invisible page change (phones): the page being left stores the picture on screen, and this script, which runs before anything else
   on the next page, puts that same picture back in its first frame. The page then builds itself underneath and removes it. */
(function () {
  var KEY = 'ka-handoff', d = null;
  try { d = JSON.parse(sessionStorage.getItem(KEY)); sessionStorage.removeItem(KEY); } catch (e) { /* storage blocked: normal page load */ }
  var here = /\/project(\.html)?$/.test(location.pathname) ? 'open' : 'back';
  if (!d || d.kind !== here || Date.now() - d.t > 15000) return;
  var el = function (tag, css, parent, cls) { var e = document.createElement(tag); if (css) e.style.cssText = css; if (cls) e.className = cls; parent.appendChild(e); return e; };
  var cover = el('div', 'position:fixed;inset:0;z-index:99999;overflow:hidden;touch-action:none;font-family:"Helvetica Neue",Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;background:' + (d.bg || '#1d2422'), document.documentElement);   // <body> does not exist yet
  cover.setAttribute('aria-hidden', 'true');
  var img;
  if (here === 'open') {          // same place and size as the top of the project page
    var hero = el('div', 'position:absolute;left:0;top:0;width:100%;height:100svh;min-height:520px;overflow:hidden', cover);
    img = el('img', 'position:absolute;left:0;top:-6%;width:100%;max-width:none;height:112%;object-fit:cover', hero);
    el('div', 'position:absolute;inset:0;background:linear-gradient(to bottom,rgba(0,0,0,.28),transparent 28%,transparent 55%,rgba(0,0,0,.5))', hero);
  } else {                        // same card as in the project list on the home page
    try { history.scrollRestoration = 'manual'; } catch (e) { /* old browser */ }
    var card = el('div', 'position:relative;height:100svh;opacity:1;visibility:visible;--bg:' + d.bg + ';--fg:' + d.fg, cover, 'card'), link = el('div', '', card, 'card__link');
    img = el('img', '', el('div', '', link, 'card__img'));
    var foot = el('div', '', link, 'card__foot'), meta = el('div', '', foot, 'card__meta');
    el('span', '', meta, 'pill').textContent = d.year || ''; el('span', '', meta, 'meta-c').textContent = d.category || ''; el('span', '', meta, 'meta-r').textContent = d.type || '';
    el('span', '', el('h3', '', foot, 'card__name')).textContent = d.title || '';
    el('span', '', foot, 'arrow').innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg>';
  }
  img.alt = ''; img.decoding = 'sync'; img.src = d.src;
  var timer = setTimeout(function () { cover.remove(); }, 8000);      // never leave anyone stuck behind it
  window.kaHandoff = { kind: here, slug: d.slug, src: d.src, done: function (fade) {
    clearTimeout(timer); window.kaHandoff = null;
    if (!fade || !cover.animate) { cover.remove(); return; }
    cover.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' }).onfinish = function () { cover.remove(); };
  } };
})();
