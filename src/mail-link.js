/* Email links: open the visitor's mail app. Many computers have no mail app set up, and then a plain mailto: link does nothing.
   So if the page is still in front after a moment (no mail app took over), a small notice offers "Open Gmail" and "Copy address".
   The buttons are real clicks, so the browser never blocks them as pop-ups. */
import './mail-link.css';

let note = null, hideT = 0;
function show(addr) {
  note?.remove(); clearTimeout(hideT);
  note = document.createElement('div');
  note.className = 'mailnote'; note.setAttribute('role', 'status');
  const msg = document.createElement('p'); msg.textContent = 'No mail app opened. Send it from here instead:';
  const row = document.createElement('div');
  const gm = document.createElement('a'); gm.className = 'mailnote__btn'; gm.textContent = 'Open Gmail'; gm.target = '_blank'; gm.rel = 'noopener noreferrer';
  gm.href = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(addr);
  const cp = document.createElement('button'); cp.type = 'button'; cp.className = 'mailnote__btn'; cp.textContent = addr;
  cp.title = 'Copy address';
  cp.addEventListener('click', async () => { try { await navigator.clipboard.writeText(addr); cp.textContent = 'Copied'; } catch { cp.textContent = 'Press Ctrl+C on: ' + addr; } });
  const x = document.createElement('button'); x.type = 'button'; x.className = 'mailnote__x'; x.setAttribute('aria-label', 'Close'); x.textContent = '\u00d7';
  x.addEventListener('click', () => note.remove());
  row.append(gm, cp); note.append(msg, row, x); document.body.append(note);
  hideT = setTimeout(() => note?.remove(), 15000);
}

document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a[href^="mailto:"]');
  if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  const addr = decodeURIComponent(a.getAttribute('href').slice(7).split('?')[0]);
  let away = false;
  const gone = () => { away = true; };
  addEventListener('blur', gone, { once: true });
  document.addEventListener('visibilitychange', gone, { once: true });
  location.href = a.getAttribute('href');
  setTimeout(() => { removeEventListener('blur', gone); if (!away && !document.hidden) show(addr); }, 1300);
});
