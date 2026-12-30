// PR22 integrated execution loader (candidate only, not merged/deployed).
// Legacy WebP art ships as base64 text packs in this repo because the repo
// has no assets/ directory. Perf order at 4Mbps:
//   1. pack0 = the four title images only, fetched alone first so the
//      title paints without competing with the main bundle / HUD pack.
//   2. main JS (gzip+base64 parts, ~65% smaller than plain text parts)
//      and the essential HUD lite pack in parallel.
//   3. Every other pack loads on demand only, when a texture/menu/region
//      actually requests it. No sequential all-pack preload.
// Pinned-commit URLs are immutable, so candidate files use force-cache.
const SR_BASE = new URL('./', location.href).href;
const SR_PH = 'https://sr-asset.invalid/';
const SR_PACKS = __PACKS__;
const SR_PACK_MAP = __PACK_MAP__;
const srPackPromises = new Map();
const srAssets = new Map();
const srWaiters = new Map();
window.__srAssetsReady = false;
function srResolve(name) {
  if (srAssets.has(name)) return Promise.resolve(srAssets.get(name));
  const idx = SR_PACK_MAP[name];
  if (idx !== undefined) srLoadPack(idx).catch((e) => console.error(e));
  return new Promise((resolve) => {
    const list = srWaiters.get(name) || [];
    list.push(resolve);
    srWaiters.set(name, list);
  });
}
function srName(url) {
  if (typeof url !== 'string' || !url.startsWith(SR_PH)) return null;
  return decodeURIComponent(url.slice(SR_PH.length).split(/[?#]/)[0]);
}
const srSrcDesc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
Object.defineProperty(HTMLImageElement.prototype, 'src', {
  configurable: true,
  enumerable: true,
  get() { return srSrcDesc.get.call(this); },
  set(value) {
    const name = srName(value);
    if (name) {
      const img = this;
      srResolve(name).then((url) => srSrcDesc.set.call(img, url));
    } else {
      srSrcDesc.set.call(this, value);
    }
  },
});
function srFixImg(img) {
  const name = srName(img.getAttribute('src') || '');
  if (!name) return;
  img.removeAttribute('src');
  srResolve(name).then((url) => srSrcDesc.set.call(img, url));
}
new MutationObserver((mutations) => {
  for (const m of mutations) {
    if (m.type === 'attributes' && m.target.tagName === 'IMG') srFixImg(m.target);
    for (const node of m.addedNodes) {
      if (node.nodeType !== 1) continue;
      if (node.tagName === 'IMG') srFixImg(node);
      if (node.querySelectorAll) node.querySelectorAll('img').forEach(srFixImg);
    }
  }
}).observe(document.documentElement, {
  childList: true, subtree: true, attributes: true, attributeFilter: ['src'],
});
const srFetch = window.fetch.bind(window);
window.fetch = (input, init) => {
  const url = typeof input === 'string' ? input : input && input.url;
  const name = srName(url || '');
  if (name) return srResolve(name).then((u) => srFetch(u, init));
  return srFetch(input, init);
};
const srXhrOpen = XMLHttpRequest.prototype.open;
const srXhrSend = XMLHttpRequest.prototype.send;
const srXhrHeader = XMLHttpRequest.prototype.setRequestHeader;
XMLHttpRequest.prototype.open = function (method, url, ...rest) {
  const name = srName(url);
  if (!name) return srXhrOpen.call(this, method, url, ...rest);
  const xhr = this;
  xhr.__srPending = { headers: [] };
  srResolve(name).then((u) => {
    const pending = xhr.__srPending;
    xhr.__srPending = null;
    srXhrOpen.call(xhr, method, u, ...rest);
    for (const [k, v] of pending.headers) srXhrHeader.call(xhr, k, v);
    srXhrSend.call(xhr, pending.body);
  });
};
XMLHttpRequest.prototype.setRequestHeader = function (k, v) {
  if (this.__srPending) { this.__srPending.headers.push([k, v]); return; }
  return srXhrHeader.call(this, k, v);
};
XMLHttpRequest.prototype.send = function (body) {
  if (this.__srPending) { this.__srPending.body = body; return; }
  return srXhrSend.call(this, body);
};
function srLoadPack(index) {
  if (srPackPromises.has(index)) return srPackPromises.get(index);
  const p = srLoadPackInner(index);
  srPackPromises.set(index, p);
  return p;
}
async function srLoadPackInner(index) {
  const res = await srFetch(SR_BASE + 'asset-packs/pack' + index + '.txt',
    { cache: 'force-cache', priority: index === 0 ? 'high' : 'auto' });
  if (!res.ok) throw new Error('asset pack ' + index + ' HTTP ' + res.status);
  const obj = await res.json();
  for (const [name, b64] of Object.entries(obj)) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }));
    srAssets.set(name, url);
    const waiters = srWaiters.get(name);
    if (waiters) {
      srWaiters.delete(name);
      waiters.forEach((resolve) => resolve(url));
    }
  }
  window.__srAssetCount = srAssets.size;
}
function srSetTitleArt() {
  const map = {
    titleBg: 'bg-field-hd.webp',
    titleHero: 'hero-knight-f.webp',
    titleSomi: 'comp-somi.webp',
    titleLighthouse: 'obj-lighthouse.webp',
  };
  for (const [id, name] of Object.entries(map)) {
    const el = document.getElementById(id);
    if (el && !el.getAttribute('src') && srAssets.has(name)) {
      srSrcDesc.set.call(el, srAssets.get(name));
    }
  }
  performance.mark('sr:title-art');
}
async function srLoadText(name, count) {
  const parts = await Promise.all(Array.from({ length: count }, async (_, k) => {
    const i = k + 1;
    const res = await srFetch(SR_BASE + 'opt-parts/' + name + i + '.txt',
      { cache: 'force-cache', priority: 'high' });
    if (!res.ok) throw new Error(name + i + ' HTTP ' + res.status);
    return res.text();
  }));
  return parts.join('');
}
// Main JS ships gzip+base64 (DecompressionStream); plain parts remain as
// the fallback for engines without it. Bytes/design are unchanged.
async function srLoadMain() {
  if (typeof DecompressionStream === 'function') {
    try {
      const b64 = await srLoadText('main-gz', __N_MAIN_GZ__);
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const stream = new Blob([bytes]).stream()
        .pipeThrough(new DecompressionStream('gzip'));
      return await new Response(stream).text();
    } catch (e) {
      console.error('main gzip failed, plain fallback', e);
    }
  }
  return srLoadText('main', __N_MAIN__);
}
// Skill icons stay lazy: fetched only when the game imports them.
window.__srSkillIcons = URL.createObjectURL(new Blob([
  'const base = ' + JSON.stringify(SR_BASE) + ';\n' +
  'let s = "";\n' +
  'for (let i = 1; i <= __N_SKILL__; i++) {\n' +
  '  const r = await fetch(base + "opt-parts/skill" + i + ".txt", { cache: "force-cache" });\n' +
  '  if (!r.ok) throw new Error("skill" + i + " HTTP " + r.status);\n' +
  '  s += await r.text();\n' +
  '}\n' +
  'const m = await import(URL.createObjectURL(new Blob([s], { type: "text/javascript" })));\n' +
  'export const SKILL_ICON_DATA = m.SKILL_ICON_DATA;\n',
], { type: 'text/javascript' }));
try {
  // 1) Title art alone first: nothing competes with the first paint.
  await srLoadPack(0).then(srSetTitleArt);
  // 2) Main bundle + essential HUD in parallel. The HUD promise is
  //    published so boot() reuses this fetch instead of downloading
  //    hud-essential-lite.js again through a script tag.
  window.__srHudLitePromise = srFetch(SR_BASE + 'assets-b/hud-essential-lite.js',
    { cache: 'force-cache', priority: 'high' })
    .then((r) => { if (!r.ok) throw new Error('hud lite HTTP ' + r.status); return r.text(); })
    .then((t) => { new Function(t)(); return true; })
    .catch((e) => { console.error(e); return false; });
  const main = await srLoadMain();
  await import(URL.createObjectURL(new Blob([main], { type: 'text/javascript' })));
} catch (e) {
  console.error(e);
  const btn = document.getElementById('titleStart');
  const err = document.getElementById('titleError');
  if (err) {
    err.hidden = false;
    err.textContent = '에셋 로딩에 실패했습니다. 네트워크를 확인하고 다시 시도해 주세요.';
  }
  if (btn) {
    btn.disabled = false;
    btn.classList.add('title-error');
    btn.textContent = '다시 시도';
    btn.onclick = () => location.reload();
  }
}
