const CACHE='sword-rune-qa-'+new URL(self.location.href).searchParams.get('v');
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys()) if(k.startsWith('sword-rune-qa-')&&k!==CACHE) await caches.delete(k); await self.clients.claim();})()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);
const immutable=/\/(assets-b|opt-parts|asset-packs|assets)\//.test(u.pathname)||/\.(webp|png|jpg|svg|woff2)$/.test(u.pathname);
e.respondWith((async()=>{const c=await caches.open(CACHE);
if(immutable){const hit=await c.match(e.request,{ignoreSearch:true});if(hit)return hit;}
try{const r=await fetch(e.request,immutable?{}:{cache:'no-store'});c.put(e.request,r.clone());return r;}
catch{return (await c.match(e.request,{ignoreSearch:true}))||Response.error();}})())});
