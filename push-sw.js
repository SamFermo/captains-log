/* push-sw.js — notifications only (NANNY-SPEC.md §17, 2026-11-18). Shows the push the nanny
   project sends, keeps a count on the home-screen icon, and opens the right page on tap.
   It has NO fetch handler on purpose: it never caches or intercepts a page, so it cannot serve a
   stale Bridge. The pages clear the badge when they open. */
'use strict';
var BADGE = 'push-badge-v1';
function getCount() {
  return caches.open(BADGE).then(function (c) { return c.match('n'); })
    .then(function (r) { return r ? r.text() : '0'; }).then(function (t) { return parseInt(t, 10) || 0; })
    .catch(function () { return 0; });
}
function setCount(n) {
  return caches.open(BADGE).then(function (c) { return c.put('n', new Response(String(n))); }).catch(function () {});
}
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('push', function (e) {
  var p = {};
  try { p = e.data ? e.data.json() : {}; } catch (x) { p = { data: { body: e.data && e.data.text() } }; }
  var d = p.data || p.notification || p;
  var title = d.title || 'Nanny';
  var opts = { body: d.body || '', tag: d.tag || undefined, renotify: !!d.tag, data: { url: d.url || 'nanny.html' }, icon: 'nanny-icon-192.png', badge: 'nanny-icon-192.png' };
  e.waitUntil(getCount().then(function (n) {
    n = n + 1;
    var b = (self.navigator && self.navigator.setAppBadge) ? self.navigator.setAppBadge(n).catch(function () {}) : null;
    return Promise.all([setCount(n), b, self.registration.showNotification(title, opts)]);
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = new URL((e.notification.data && e.notification.data.url) || 'nanny.html', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    var path = url.split('#')[0];
    for (var i = 0; i < list.length; i++) {
      if (list[i].url.split('#')[0] === path && 'focus' in list[i]) {
        /* Same page already open: tell it where to go (a repeat #nanny fires no hashchange). */
        list[i].postMessage({ nnOpen: url });
        return list[i].focus();
      }
    }
    return self.clients.openWindow(url);
  }));
});
/* A page tells the worker it was opened, so the count starts again from zero. */
self.addEventListener('message', function (e) {
  if (e.data === 'clear-badge') e.waitUntil(Promise.all([setCount(0), self.navigator && self.navigator.clearAppBadge ? self.navigator.clearAppBadge().catch(function () {}) : null]));
});
