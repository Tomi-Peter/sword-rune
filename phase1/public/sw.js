// 검과 룬 service worker: network-first for the game page (fresh updates),
// cache fallback for offline play.
// Stage 16: the cache name is injected at build time (vite.config.ts) from the
// build id of the shipped sources. Every deploy that changes shipped files gets
// a new cache name, so install/activate replaces the old SW and deletes the old
// cache instead of serving stale SFX/BGM (the old hardcoded 'sword-rune-v138'
// never changed, and ignoreSearch:true matched versioned URLs to old files).
const CACHE = 'sword-rune-__BUILD_ID__';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon.svg'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  // Never delete QA caches: /qa/ is a separate environment with its own SW.
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && !k.startsWith('sword-rune-qa-')).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// The previous SW may still finish an in-flight request after activate deleted
// its cache and recreate it. Once this SW starts serving (old controller gone),
// prune any other prod cache again so no stale cache lingers on disk.
let prunedOldCaches = false;
async function pruneOldCaches() {
  const keys = await caches.keys();
  await Promise.all(keys.filter((k) => k !== CACHE && k.startsWith('sword-rune-') && !k.startsWith('sword-rune-qa-')).map((k) => caches.delete(k)));
}
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  if (!prunedOldCaches) {
    prunedOldCaches = true;
    e.waitUntil(pruneOldCaches().catch(() => {}));
  }
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  // QA environment separation: production SW must not intercept /qa/
  // navigations or assets (it previously served the prod index fallback
  // and cached QA pages under the prod cache).
  if (/(^|\/)qa(\/|$)/.test(url.pathname)) return;
  if (e.request.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/')) {
    e.respondWith(fetch(e.request)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match('./index.html', { ignoreSearch: true })));
    return;
  }
  // Match including the query string: versioned URLs (audio ?v=<build id>,
  // assets-b ?v=<build id>) miss older entries after a deploy and refetch.
  // Only successful responses are stored so a transient 4xx/5xx is never
  // cached in place of the real file.
  e.respondWith(caches.match(e.request)
    .then((hit) => hit || fetch(e.request).then((res) => {
      if (res && res.ok && res.status === 200 && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
      }
      return res;
    })));
});
