// Stage 21 3차 [21-3] — 지역 안내 NPC 12명 전용 원화 키/폴백 규칙.
// 기존 `npc-girl` + setTint() 재사용을 제거하고 지역별 NPC 원화를 연결한다.
// 원화(WebP, 투명 배경, 420px 높이)는 src/assets/npc/npc-<id>.webp 에 있다.
// 리아(comp-ria)는 기존 승인 원화를 그대로 쓰므로 이 목록에 없다.

export const NPC_ART_IDS = ['noa', 'sera', 'rumi', 'eve', 'ren', 'sein', 'luna', 'citadel', 'trench', 'forge', 'storm', 'temple'] as const;
export type NpcArtId = (typeof NPC_ART_IDS)[number];

/** 전용 원화가 없거나 로드에 실패했을 때 쓰는 기존 안전 텍스처. */
export const NPC_TEXTURE_FALLBACK = 'npc-girl';

export const npcTextureKey = (id: NpcArtId): string => `npc-${id}`;
export const NPC_ART_TEXTURE_KEYS: string[] = NPC_ART_IDS.map(npcTextureKey);

export const isNpcArtTextureKey = (key: string | undefined): boolean =>
  !!key && NPC_ART_TEXTURE_KEYS.includes(key);

/**
 * POI id → 전용 원화 id.
 * forest~plateau 7명은 `id` 그대로('noa'…'luna'), Lv.200 5개 지역은
 * `<region>_npc` 규칙('citadel_npc' 등)을 쓴다. 해당 없으면 undefined(→ npc-girl 폴백).
 */
export function npcArtIdForPoi(poiId: string | undefined): NpcArtId | undefined {
  if (!poiId) return undefined;
  const bare = poiId.endsWith('_npc') ? poiId.slice(0, -4) : poiId;
  return (NPC_ART_IDS as readonly string[]).includes(bare) ? (bare as NpcArtId) : undefined;
}

/** 전용 원화 텍스처가 준비되지 않았으면 npc-girl 로 안전하게 폴백한다. */
export function resolveNpcTextureKey(poiId: string | undefined, has: (key: string) => boolean): string {
  const id = npcArtIdForPoi(poiId);
  if (!id) return NPC_TEXTURE_FALLBACK;
  const key = npcTextureKey(id);
  return has(key) ? key : NPC_TEXTURE_FALLBACK;
}
