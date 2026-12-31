// QA 실행 패키지 전용 서비스워커 (운영 PWA 서비스워커 sw.js 는 건드리지 않는다).
// 고정 SHA raw.githack URL 에서 QA 패키지를 캐시해 오프라인/재방문 로드도 유지한다.
//
// 2026-12-31 수정 (qa-sw.js 만 근본 수정):
//   raw.githack.com 은 자산을 301 → raw.githubusercontent.com 으로 리다이렉트한다.
//   이전 구현은 e.respondWith(fetch(e.request)) 결과(redirected=true)를 no-cors <img> 요청에
//   그대로 돌려줬고, Chromium 은 "a redirected response was used for a request whose
//   redirect mode is not 'follow'" 로 거부해 warm 재방문에서 net::ERR_FAILED 가 났다.
//   표준 해결: CORS 로 읽을 수 있는 응답을 받아 새 Response 로 다시 감싸 redirected 플래그를
//   지운 뒤(본문·상태·헤더 유지) 캐시하고 반환한다. 캐시에 남은 예전 redirected 응답도 같은
//   방식으로 정리해서 돌려준다.
const CACHE = 'sword-rune-qa-' + new URL(self.location.href).searchParams.get('v');

self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) {
    if (k.startsWith('sword-rune-qa-') && k !== CACHE) await caches.delete(k);
  }
  await self.clients.claim();
})()));

// redirected 응답은 새 Response 로 감싸 플래그를 지운다(Content-Encoding/Length 는 본문이 이미
// 디코드된 상태이므로 제거 — 이중 해제 방지).
function unredirect(res) {
  if (!res) return res;
  if (res.type === 'opaqueredirect' || res.type === 'opaque' || res.status === 0 || !res.redirected) return res;
  const headers = new Headers(res.headers);
  headers.delete('content-encoding');
  headers.delete('content-length');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return;
  const immutable = /\/(assets-b|opt-parts|asset-packs|assets)\//.test(u.pathname) || /\.(webp|png|jpg|svg|woff2)$/.test(u.pathname);
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    if (immutable) {
      const hit = await c.match(e.request, { ignoreSearch: true });
      if (hit) return unredirect(hit);
    }
    try {
      let r;
      try {
        // CORS 요청으로 받으면 리다이렉트를 따라간 뒤에도 본문·헤더를 읽을 수 있다.
        r = await fetch(u.href, { mode: 'cors', credentials: 'omit', redirect: 'follow', cache: immutable ? 'default' : 'no-store' });
      } catch {
        r = await fetch(e.request);
      }
      const clean = unredirect(r);
      if (clean && clean.ok && clean.status < 300 && clean.type !== 'opaque') {
        try { await c.put(e.request, clean.clone()); } catch { /* cache quota/opaque */ }
      }
      return clean;
    } catch {
      const hit = await c.match(e.request, { ignoreSearch: true });
      return unredirect(hit) || Response.error();
    }
  })());
});
