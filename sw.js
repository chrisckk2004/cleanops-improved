/* 2519 Culture PWA service worker — network-first，永遠攞最新版，避免舊緩存問題
   v3 (2026-12-12)：bump 版本強制更新；HTML/navigation 一律 no-store 繞過
   GitHub Pages HTTP 快取（max-age=600），修復手機舊版 app.html 爆舊 bug。 */
const CACHE = "xinfa-v3-20261212";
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
