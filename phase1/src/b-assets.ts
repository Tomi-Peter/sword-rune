// B안 original assets, pinned to the exact GitHub commits registered by
// the user. The operating game serves the exact original PNG bytes from
// same-origin text packs (see make_b_asset_packs.py): no remake, recolor,
// crop, filter, tint, compression, or substitution is applied. Only
// display size, layering, and gauge clipping are done at runtime.
import { B_ASSET_PACKS } from './b-asset-packs';
import { assetVersionQuery } from './buildInfo';
import { WORLD_B_BG_LEGACY, WORLD_B_REGION_MAP, WORLD_B_SHARED_MAP } from './world-b-map';
export { WORLD_B_BG_LEGACY };

export const B_BAG_ASSET_BASE =
  'https://raw.githubusercontent.com/Tomi-Peter/sword-rune/538baca6a70a48546b7b6e36bb1769d3c221ab01/art/bag-b-v1';
export const B_HUD_ASSET_BASE =
  'https://raw.githubusercontent.com/Tomi-Peter/sword-rune/c83c8440e1a597a66747befc836925c12dd1268a/art/hud-b-v1';
export const B_ENEMY_ASSET_BASE =
  'https://raw.githubusercontent.com/Tomi-Peter/sword-rune/0bd1159e1a0a73d212dd2307a487a4b5322e319b/art/enemies-b-v1';
export const B_WORLD_ASSET_BASE =
  'https://raw.githubusercontent.com/Tomi-Peter/sword-rune/be0e54449643a9ae356df59f9ccd3e391e76d302/art/world-b-v1';
export const B_POTION_ASSET_BASE =
  'https://raw.githubusercontent.com/Tomi-Peter/sword-rune/b38b442e78d26873432bd8c6436cdaac2173f48d/art/potions-b-v1';
export { B_ASSET_PACKS };

const PLACEHOLDER =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
type BAssetRegistry = Record<string, string>;
const registry = (): BAssetRegistry => {
  const w = window as unknown as { __SR_B_ASSETS__?: BAssetRegistry };
  w.__SR_B_ASSETS__ = w.__SR_B_ASSETS__ || {};
  return w.__SR_B_ASSETS__;
};
// ChatGPT lightweight HUD pack (art/hud-b-lite-v1 @ f046c43): same asset
// IDs/design, lossless WebP at display size. Lite data wins over the
// original core packs so HUD art never swaps/flickers after entry.
const LITE_KEYS = new Set([
  'hud-icon:nav_adventure','hud-icon:nav_character','hud-icon:nav_bag',
  'hud-icon:nav_companions','hud-icon:nav_quests','hud-icon:nav_settings',
  'hud-icon:gold_coin','hud-icon:essence_gem',
  'hud-component:portrait_frame','hud-component:character_nameplate',
  'hud-component:currency_capsule','hud-component:level_badge',
  'hud-component:meter_track','hud-component:hp_fill',
  'hud-component:mp_fill','hud-component:nav_selected',
  'hud-component:nav_bar',
]);
const liteRegistry = (): BAssetRegistry => {
  const w = window as unknown as { __SR_B_LITE__?: BAssetRegistry };
  w.__SR_B_LITE__ = w.__SR_B_LITE__ || {};
  return w.__SR_B_LITE__;
};
export const bAssetData = (key: string): string | undefined =>
  liteRegistry()[key] ?? registry()[key];
export const bAssetUrl = (key: string): string => bAssetData(key) ?? PLACEHOLDER;
export const bBagIconUrl = (id: string): string => bAssetUrl(`bag-icon:${id}`);
export const bBagFrameUrl = (id: string): string => bAssetUrl(`bag-frame:${id}`);
export const bHudIconUrl = (id: string): string => bAssetUrl(`hud-icon:${id}`);
export const bHudComponentUrl = (id: string): string => bAssetUrl(`hud-component:${id}`);
export const bPotionIconUrl = (id: string): string => bAssetUrl(`potion:${id}`);
export const bEnemySpriteUrl = (monsterId: string): string => bAssetUrl(`enemy:${monsterId}`);
export const bEnemyTextureKey = (monsterId: string): string => `enemy-b-${monsterId}`;

const packPromises = new Map<string, Promise<boolean>>();
// Pack location: production serves assets-b/ at the site root. The QA
// build lives under /qa/, so approved production packs resolve via
// ../assets-b/, while QA-only packs (core-11/12 staff/bow, not yet on
// production) ship under qa/assets-b/ and are the retry candidate.
export function bPackCandidates(file: string): string[] {
  const qa = /(^|\/)qa(\/|$)/.test(location.pathname);
  const local = new URL(`assets-b/${file}${assetVersionQuery()}`, location.href).href;
  if (!qa) return [local];
  // Absolute URLs only: a relative ../assets-b resolves against the
  // document <base> (production root) and escapes /sword-rune/ entirely.
  const prod = new URL(`../assets-b/${file}${assetVersionQuery()}`, location.href).href;
  // QA-only packs (core-11/12 staff/bow) ship under qa/assets-b/.
  // Lite packs ship with the candidate (qa/integrated/assets-b, qa/assets-b);
  // never fall back to production originals (duplicate download / masking).
  return /^(lite-|hud-).*\.js$/.test(file) ? [local] : [prod, local];
}
const loadedPackFiles = new Set<string>();
let hudLitePromise: Promise<boolean> | null = null;
export function loadHudLitePack(): Promise<boolean> {
  if (hudLitePromise) return hudLitePromise;
  // Perf: the execution loader starts the essential HUD fetch before the
  // main bundle runs and publishes its promise; reuse it instead of
  // downloading hud-essential-lite.js a second time via a script tag.
  const shared = (window as unknown as {
    __srHudLitePromise?: Promise<boolean>;
  }).__srHudLitePromise;
  if (shared) {
    hudLitePromise = shared.then((ok) => {
      const reg = registry(); const lite = liteRegistry();
      for (const k of LITE_KEYS) if (reg[k]) lite[k] = reg[k];
      applyBAssetDom();
      return ok && Object.keys(lite).length === LITE_KEYS.size;
    });
    return hudLitePromise;
  }
  // Execution loader may have already fetched+executed the lite pack.
  const pre = registry(); const lite0 = liteRegistry();
  for (const k of LITE_KEYS) if (pre[k]) lite0[k] = pre[k];
  if (Object.keys(lite0).length === LITE_KEYS.size) {
    applyBAssetDom();
    hudLitePromise = Promise.resolve(true);
    return hudLitePromise;
  }
  hudLitePromise = new Promise<boolean>((resolve) => {
    const script = document.createElement('script');
    const timer = window.setTimeout(() => resolve(false), 30000);
    const candidates = bPackCandidates('hud-essential-lite.js');
    let attempt = 0;
    script.src = candidates[0];
    script.async = true;
    script.onload = () => {
      window.clearTimeout(timer);
      const reg = registry(); const lite = liteRegistry();
      for (const k of LITE_KEYS) if (reg[k]) lite[k] = reg[k];
      applyBAssetDom();
      resolve(Object.keys(lite).length === LITE_KEYS.size);
    };
    script.onerror = () => {
      attempt += 1;
      if (attempt < candidates.length) { script.src = candidates[attempt]; return; }
      window.clearTimeout(timer); resolve(false);
    };
    document.head.appendChild(script);
  });
  return hudLitePromise;
}
export function loadBAssetPack(name: string): Promise<boolean> {
  const existing = packPromises.get(name);
  if (existing) return existing;
  // Essential-first: HUD/nav/currency art lives in core-1..5; bag icons
  // (core-6..10) are non-essential and load lazily after entry.
  const all = name === 'core-essential' ? []
    : (B_ASSET_PACKS[name] ?? []);
  const files = all.filter((f) => !loadedPackFiles.has(f));
  const promise = Promise.all(files.map((file) => new Promise<boolean>((resolve) => {
    const script = document.createElement('script');
    const timer = window.setTimeout(() => resolve(false), 30000);
    const candidates = bPackCandidates(file);
    let attempt = 0;
    script.src = candidates[0];
    script.async = true;
    script.onload = () => { window.clearTimeout(timer); loadedPackFiles.add(file); resolve(true); };
    script.onerror = () => {
      attempt += 1;
      if (attempt < candidates.length && candidates[attempt] !== candidates[attempt - 1]) {
        script.src = candidates[attempt];
        return;
      }
      window.clearTimeout(timer); resolve(false);
    };
    document.head.appendChild(script);
  }))).then((results) => {
    const ok = results.every(Boolean);
    if (name === 'core' || name === 'core-essential') applyBAssetDom();
    // R07: a failed pack must not be cached forever; next region entry
    // refetches it instead of keeping legacy background art permanently.
    if (!ok && packPromises.get(name) === promise) packPromises.delete(name);
    return ok;
  });
  packPromises.set(name, promise);
  return promise;
}

// R07: the region background lives in the first chunk of every world
// pack. Loading only that chunk first lets the background swap without
// waiting for the decor chunks behind it.
const packHeadPromises = new Map<string, Promise<boolean>>();
export function loadBAssetPackHead(name: string): Promise<boolean> {
  const existing = packHeadPromises.get(name);
  if (existing) return existing;
  const file = (B_ASSET_PACKS[name] ?? [])[0];
  if (!file) return Promise.resolve(false);
  const promise = new Promise<boolean>((resolve) => {
    const script = document.createElement('script');
    const timer = window.setTimeout(() => resolve(false), 30000);
    const candidates = bPackCandidates(file);
    let attempt = 0;
    script.src = candidates[0];
    script.async = true;
    script.onload = () => { window.clearTimeout(timer); loadedPackFiles.add(file); resolve(true); };
    script.onerror = () => {
      attempt += 1;
      if (attempt < candidates.length && candidates[attempt] !== candidates[attempt - 1]) {
        script.src = candidates[attempt];
        return;
      }
      window.clearTimeout(timer); resolve(false);
    };
    document.head.appendChild(script);
  }).then((ok) => {
    if (!ok && packHeadPromises.get(name) === promise) packHeadPromises.delete(name);
    return ok;
  });
  packHeadPromises.set(name, promise);
  return promise;
}

export function applyBAssetDom(): void {
  document.querySelectorAll<HTMLImageElement>('[data-b-asset]').forEach((img) => {
    const data = bAssetData(img.dataset.bAsset ?? '');
    if (data) { if (img.src !== data) img.src = data; const done = () => img.classList.add('b-loaded'); if (img.complete && img.naturalWidth > 1) done(); else if (!img.classList.contains('b-loaded')) { img.addEventListener('load', done, { once: true }); img.addEventListener('error', () => img.classList.remove('b-loaded'), { once: true }); } }
  });
  const vars: Record<string, string> = {
    '--b-button-cream': 'hud-component:button_cream',
    '--b-button-gold': 'hud-component:button_gold',
    '--b-panel-cream': 'hud-component:panel_cream',
    '--b-nav-bar': 'hud-component:nav_bar',
    '--b-currency': 'hud-component:currency_capsule',
    '--b-level-badge': 'hud-component:level_badge',
  };
  for (const [cssVar, key] of Object.entries(vars)) {
    const data = bAssetData(key);
    if (data && document.documentElement.style.getPropertyValue(cssVar) !== `url("${data}")`) document.documentElement.style.setProperty(cssVar, `url("${data}")`);
  }
  // Stage 2: approved .sr-ui HUD/menu border-image art (468b2222 common-ui.css
  // reads --nameplate / --nav-art from the .sr-ui root).
  const shellVars: Record<string, string> = {
    '--nameplate': 'hud-component:character_nameplate',
    '--nav-art': 'hud-component:nav_bar',
  };
  const shells = document.querySelectorAll<HTMLElement>('.sr-ui');
  if (shells.length) {
    for (const [cssVar, key] of Object.entries(shellVars)) {
      const data = bAssetData(key);
      if (!data) continue;
      for (const el of shells) {
        if (el.style.getPropertyValue(cssVar) !== `url("${data}")`) el.style.setProperty(cssVar, `url("${data}")`);
      }
    }
  }
}

// The registered bag set has 25 equipment illustrations. Existing item IDs,
// stats, grades, sets, saves, and economy are unchanged; this table only
// chooses which original illustration represents each existing definition.
// staff1/bow1 use the registered additions pack (PR #18,
// art/bag-b-weapon-additions-v1 @ 884b365): exact original PNG bytes in
// core-11/12, display-fit only. Every equipment definition maps to a
// registered PNG; the temporary staff/bow SVG must never reappear.
export const ITEM_B_ICON: Record<string, string> = {
  sword1: 'weapon_ice_sword', sword2: 'weapon_violet_sword',
  staff1: 'weapon_sprout_staff', bow1: 'weapon_wind_bow',
  armor1: 'armor_red_leather', armor2: 'armor_silver_blue',
  helm1: 'helmet_blue_hood', helm2: 'helmet_silver_winged',
  boots1: 'boots_tan_leather', boots2: 'boots_bronze',
  ring1: 'ring_sapphire', ring2: 'ring_ruby',
  neck1: 'pendant_cyan', neck2: 'pendant_violet',

  forestSword: 'weapon_violet_sword', forestArmor: 'armor_azure_heavy',
  forestHelm: 'helmet_blue_hood', forestBoots: 'boots_forest',
  desertSword: 'weapon_gold_sword', desertArmor: 'armor_gold_plate',
  desertHelm: 'helmet_gold_winged', desertBoots: 'boots_tan_leather',
  snowSword: 'weapon_ice_sword', snowArmor: 'armor_silver_blue',
  snowHelm: 'helmet_silver_winged', snowBoots: 'boots_cobalt',
  abyssSword: 'weapon_violet_sword', abyssArmor: 'armor_cobalt_plate',
  abyssHelm: 'helmet_violet_closed', abyssBoots: 'boots_dark_leather',
  abyssRing: 'ring_ruby', abyssNeck: 'pendant_violet',

  canyonSword: 'weapon_ruby_sword', canyonArmor: 'armor_red_leather',
  canyonHelm: 'helmet_gold_winged', canyonBoots: 'boots_bronze',
  canyonRing: 'ring_ruby', canyonNeck: 'pendant_violet',
  ruinsSword: 'weapon_violet_sword', ruinsArmor: 'armor_cobalt_plate',
  ruinsHelm: 'helmet_violet_closed', ruinsBoots: 'boots_dark_leather',
  ruinsRing: 'ring_ruby', ruinsNeck: 'pendant_violet',
  plateauSword: 'weapon_ice_sword', plateauArmor: 'armor_silver_blue',
  plateauHelm: 'helmet_silver_winged', plateauBoots: 'boots_cobalt',
  plateauRing: 'ring_sapphire', plateauNeck: 'pendant_cyan',

  citadelSword: 'weapon_ice_sword', citadelHelm: 'helmet_silver_winged',
  citadelArmor: 'armor_silver_blue', citadelBoots: 'boots_cobalt',
  citadelRing: 'ring_sapphire', citadelNeck: 'pendant_cyan',
  trenchSword: 'weapon_violet_sword', trenchHelm: 'helmet_blue_hood',
  trenchArmor: 'armor_azure_heavy', trenchBoots: 'boots_cobalt',
  trenchRing: 'ring_sapphire', trenchNeck: 'pendant_cyan',
  forgeSword: 'weapon_gold_sword', forgeHelm: 'helmet_gold_winged',
  forgeArmor: 'armor_gold_plate', forgeBoots: 'boots_bronze',
  forgeRing: 'ring_ruby', forgeNeck: 'pendant_violet',
  stormSword: 'weapon_violet_sword', stormHelm: 'helmet_violet_closed',
  stormArmor: 'armor_cobalt_plate', stormBoots: 'boots_dark_leather',
  stormRing: 'ring_sapphire', stormNeck: 'pendant_cyan',
  templeSword: 'weapon_gold_sword', templeHelm: 'helmet_gold_winged',
  templeArmor: 'armor_gold_plate', templeBoots: 'boots_bronze',
  templeRing: 'ring_ruby', templeNeck: 'pendant_violet',
  transcendentSword: 'weapon_gold_sword', transcendentHelm: 'helmet_gold_winged',
  transcendentArmor: 'armor_gold_plate', transcendentBoots: 'boots_bronze',
  transcendentRing: 'ring_ruby', transcendentNeck: 'pendant_violet',
};

// Registered potion originals (art/potions-b-v1, commit b38b442): exact
// PNG bytes, same asset in bag/filter/detail/quick-slot. Filter chip
// reuses hpPotion scaled down, per the registered README handoff.
export const POTION_B_IDS = ['hpPotion', 'mpPotion', 'hpPotionL', 'cleansePotion'] as const;

export const GRADE_B_FRAME: Record<string, string> = {
  '일반': 'slate',
  '희귀': 'blue',
  '영웅': 'purple',
  '전설': 'gold',
  '신화': 'gold',
  '초월': 'gold',
};

export const FILTER_B_ICON: Record<string, string> = {
  all: 'filter_all',
  weapon: 'filter_weapon',
  helmet: 'filter_helmet',
  armor: 'filter_armor',
  boots: 'filter_boots',
  ring: 'filter_ring',
  necklace: 'filter_necklace',
};

export const NAV_B_ICON: Record<string, string> = {
  explore: 'nav_adventure',
  hero: 'nav_character',
  bag: 'nav_bag',
  party: 'nav_companions',
  quest: 'nav_quests',
  settings: 'nav_settings',
};

// r129: B안 world backgrounds/objects. Resolution follows the registered
// manifest mapping rules exactly: decoration by region + legacy texture
// key, POI art by region + POI kind, shared chest/portal/statue art, the
// dungeon entrance and raid altar specials. Coordinates, colliders, POI
// IDs, labels, and handlers are untouched; only the texture changes and
// the per-instance legacy tint is removed for mapped originals.
export const bWorldBgKey = (regionId: string): string => `world-b-bg-${regionId}`;
export const bWorldBgData = (regionId: string): string | undefined =>
  bAssetData(`world-bg:${regionId}`);
export const bWorldObjData = (textureKey: string): string | undefined =>
  bAssetData(`world:${textureKey}`);

export function worldDecorTexture(regionId: string, legacyKey: string): string | null {
  const groups = WORLD_B_REGION_MAP[regionId];
  if (!groups) return null;
  return groups.decoration?.[legacyKey]
    ?? groups.special?.[legacyKey]
    ?? groups.boundary?.[legacyKey]
    ?? null;
}

export function worldPoiTexture(regionId: string, kind: string,
                                poiId?: string): string | null {
  const poi = WORLD_B_REGION_MAP[regionId]?.poi ?? {};
  if (poiId === 'raid_altar') return poi.altar ?? null;
  if (kind === 'dungeon') return poi.portal ?? WORLD_B_SHARED_MAP['prop-portal'] ?? null;
  if (kind === 'portal') return poi.regionPortal ?? WORLD_B_SHARED_MAP['prop-portal'] ?? null;
  if (kind === 'chest') return poi.chest ?? WORLD_B_SHARED_MAP['prop-chest'] ?? null;
  if (kind === 'statue') return poi.statue ?? WORLD_B_SHARED_MAP['prop-statue'] ?? null;
  if (kind === 'event') return poi.event ?? null;
  if (kind === 'gather') return poi.gather ?? null;
  return null;
}

export function worldRegionTextureKeys(regionId: string): string[] {
  const keys = new Set<string>();
  const groups = WORLD_B_REGION_MAP[regionId] ?? {};
  for (const entries of Object.values(groups)) {
    for (const tex of Object.values(entries)) keys.add(tex);
  }
  for (const tex of Object.values(WORLD_B_SHARED_MAP)) keys.add(tex);
  return [...keys];
}

export const WORLD_B_SHARED_KEYS = new Set(Object.values(WORLD_B_SHARED_MAP));
