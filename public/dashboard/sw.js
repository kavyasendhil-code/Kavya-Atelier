/* Dashboard service worker: shows push notifications (even when the dashboard is closed) and opens the right enquiry when tapped. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'New enquiry', {
    body: d.body || 'Open the dashboard to read it.',
    icon: '/dashboard/icon-192.png', badge: '/dashboard/icon-192.png',
    tag: d.tag || 'enquiry', renotify: true, data: { url: d.url || '/dashboard/#/enquiries' },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  // only ever open a page inside /dashboard/ on this same site
  let url = self.location.origin + '/dashboard/';
  try { const u = new URL((e.notification.data && e.notification.data.url) || '/dashboard/', self.location.origin); if (u.origin === self.location.origin && u.pathname.startsWith('/dashboard/')) url = u.href; } catch {}
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) if (c.url.includes('/dashboard/') && 'focus' in c) { c.navigate(url); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
