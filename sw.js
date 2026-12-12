/* 2519 Culture PWA service worker — network-first，永遠攞最新版，避免舊緩存問題
   v3 (2026-12-12)：bump 版本強制更新；HTML/navigation 一律 no-store 繞過
   GitHub Pages HTTP 快取（max-age=600），修復手機舊版 app.html 爆舊 bug。 */
const CACHE = "xinfa-v4-20261213";
self.addEventListener("install", e => { self.skipWaiting(); });
self.addEventListener("message", e => {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return; // Supabase 等外部請求直通
  const isHtml = e.request.mode === "navigate" ||
    url.pathname.endsWith("/") || url.pathname.endsWith(".html");
  e.respondWith(
    fetch(e.request, isHtml ? { cache: "no-store" } : undefined).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request))
  );
});

/* 第二階段：推送通知（Web Push / 系統通知點擊） */
self.addEventListener("push", e => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch (_) { data = { body: e.data ? e.data.text() : "" }; }
  const title = data.title || "2519 Culture";
  e.waitUntil(self.registration.showNotification(title, {
    body: data.body || "有新通知",
    icon: "icon-192.png",
    badge: "icon-192.png",
    tag: data.tag || "2519-notification",
    data: { url: data.url || "./app.html", page: data.page || "notifications" }
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || "./app.html";
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    for (const c of list) { if ("focus" in c) return c.focus(); }
    return clients.openWindow(target);
  }));
});
