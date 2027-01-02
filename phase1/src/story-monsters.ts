// Stage 09 — Story v2 경량 스토리 몬스터 5종 (PR #37 `docs/story-v2-monsters-20261231`, 70ab08cb).
// 채택된 런타임 WebP 5종의 "격리된 표시 변형(presentation variant)" 메타데이터.
//
// 충돌 방지 계약(docs/development-plan/story/STORY_MONSTER_DESIGN_LIGHTWEIGHT_COLLISION_20261231.md):
//  - MONSTERS(96종)·도감 60종 allowlist(CODEX_PAGES)·REGIONS·전투/보상/지역 클리어 권위를 바꾸지 않는다.
//  - 스토리 전용 id/외형은 기존 `enemy-b-*` 텍스처 키와 다른 별도 키/경로를 쓰고,
//    장면(sceneId)이 지정된 경우에만 노출한다. 일반 필드/반복 사냥에는 섞이지 않는다.
//  - 새 5종을 base64로 JS 번들에 넣지 않는다. `public/story-monsters/*.webp` 정적 파일을
//    장면에서 필요한 1종만 기존 직렬 텍스처 큐로 지연 로드한다.
//  - HP/ATK/DEF/보상/패턴은 항상 baseMonsterId의 기존 MONSTERS def를 그대로 쓴다.
// 원문 manifest: art/story-monsters-v1/manifest.json (sha256 9081a24f…c41139)
import { MONSTERS, type MonsterDef } from './data';

export type StoryMonsterId =
  | 'story-rift-slime'
  | 'story-rune-ent'
  | 'story-forgotten-knight'
  | 'story-rift-tracker'
  | 'story-rift-watcher';

/** 스토리 v2 장면 id (STORY_EARLY_STORYBOARD_V2_20261231.md). */
export type StorySceneId = 'SC-001' | 'SC-010' | 'SC-020' | 'SC-030' | 'SC-050';

/**
 * 이 외형이 활성화되는 장면.
 * - SC-001/SC-010/SC-050: 실제 필드 전투가 있는 장면에만 연결한다.
 * - future-only: SC-020/SC-030은 v2에서 추가 전투가 없으므로 아직 장면에 묶지 않는다(향후 슬롯).
 */
export type StoryMonsterScene = 'SC-001' | 'SC-010' | 'SC-050' | 'future-only';

export interface StoryMonsterDef {
  id: StoryMonsterId;
  /** 해당 장면에서만 쓰는 스토리 별칭. 기존 도감/보스 이름은 바꾸지 않는다. */
  name: string;
  /** 기존 몬스터 템플릿 id — 수치·패턴·지역 권위는 이 def를 그대로 쓴다. */
  baseMonsterId: string;
  sceneId: StoryMonsterScene;
  /** 빌드 산출물 루트 기준 상대 경로(dist/story-monsters/*.webp). */
  assetPath: string;
  width: number;
  height: number;
  bytes: number;
  sha256: string;
  encoding: string;
  /** manifest.json의 제안 용량 목표(바이트). */
  targetBytes: number;
}

/** PR #37에서 채택한 산출물 고정값. */
export const STORY_MONSTER_SOURCE = {
  pr: 37,
  branch: 'docs/story-v2-monsters-20261231',
  commit: '70ab08cb2f5f6b097fbf13f4ecb8e874ac5f918a',
  manifestPath: 'art/story-monsters-v1/manifest.json',
  manifestSha256: '9081a24fe09b0ff1abfe43be4eebab914f8952725c2b2acfab2d51b213c41139',
  runtimeTotalBytes: 181068,
} as const;

export const STORY_MONSTERS: readonly StoryMonsterDef[] = [
  {
    id: 'story-rift-slime',
    name: '균열 슬라임',
    baseMonsterId: 'slime',
    sceneId: 'SC-001',
    assetPath: 'story-monsters/story-rift-slime.webp',
    width: 256,
    height: 235,
    bytes: 22700,
    sha256: '59cc6898f710f3f6882e6ae8336e65ca392d467139f3a674be29e7b704bf02ec',
    encoding: 'WebP lossy q90, alpha quality 100 requested, sRGBA',
    targetBytes: 45000,
  },
  {
    id: 'story-rune-ent',
    name: '룬에 잠식된 엔트',
    baseMonsterId: 'forestBoss',
    sceneId: 'SC-010',
    assetPath: 'story-monsters/story-rune-ent.webp',
    width: 384,
    height: 342,
    bytes: 56624,
    sha256: 'fe3efeb8534c85e3be026fb9caa4053b4cbd5959553ee3ac48743199cb05fce8',
    encoding: 'WebP lossy q90, alpha quality 100 requested, sRGBA',
    targetBytes: 80000,
  },
  {
    id: 'story-forgotten-knight',
    name: '잊힌 룬 기사',
    baseMonsterId: 'desertSkeleton',
    sceneId: 'future-only',
    assetPath: 'story-monsters/story-forgotten-knight.webp',
    width: 256,
    height: 246,
    bytes: 23810,
    sha256: '513f1774f5a298f23d5896ed0d1bd34db3c4780b9f5538ef5c1d128dc6e90b4e',
    encoding: 'WebP lossy q90, alpha quality 100 requested, sRGBA',
    targetBytes: 45000,
  },
  {
    id: 'story-rift-tracker',
    name: '균열의 추적자',
    baseMonsterId: 'snowWolf',
    sceneId: 'future-only',
    assetPath: 'story-monsters/story-rift-tracker.webp',
    width: 256,
    height: 205,
    bytes: 23322,
    sha256: 'bd890f79a2522966a6a03f1fd3bdc72149c68a8562fab3a61c8e186117bf704b',
    encoding: 'WebP lossy q90, alpha quality 100 requested, sRGBA',
    targetBytes: 45000,
  },
  {
    id: 'story-rift-watcher',
    name: '균열의 감시자',
    baseMonsterId: 'canyonBoss',
    sceneId: 'SC-050',
    assetPath: 'story-monsters/story-rift-watcher.webp',
    width: 377,
    height: 384,
    bytes: 54612,
    sha256: '828ace14e6a008d8142428e54efab0d13115761a546eb10bbda8a2039abc770b',
    encoding: 'WebP lossy q90, alpha quality 100 requested, sRGBA',
    targetBytes: 80000,
  },
];

export const STORY_MONSTER_BY_ID: ReadonlyMap<StoryMonsterId, StoryMonsterDef> = new Map(
  STORY_MONSTERS.map(def => [def.id, def]),
);

/**
 * 활성 장면 → 스토리 외형 1:1 매핑.
 * SC-020/SC-030은 v2에서 추가 전투가 없으므로 의도적으로 비어 있다(향후 승인 시 추가).
 */
export const STORY_MONSTER_BY_SCENE: ReadonlyMap<StorySceneId, StoryMonsterDef> = new Map(
  STORY_MONSTERS
    .filter((def): def is StoryMonsterDef & { sceneId: StorySceneId } => def.sceneId !== 'future-only')
    .map(def => [def.sceneId, def]),
);

export function isStoryMonsterId(value: unknown): value is StoryMonsterId {
  return typeof value === 'string' && STORY_MONSTER_BY_ID.has(value as StoryMonsterId);
}

/** 기존 `enemy-b-<id>`와 절대 겹치지 않는 별도 텍스처 키. */
export function storyMonsterTextureKey(id: StoryMonsterId): string {
  return `story-monster-${id}`;
}

/** 지연 로드 URL — 문서 base('./') 기준 상대 경로. base64 data URL이 아니다. */
export function storyMonsterAssetUrl(id: StoryMonsterId): string {
  return STORY_MONSTER_BY_ID.get(id)?.assetPath ?? '';
}

/** 활성 장면에 연결된 스토리 외형(없으면 undefined). */
export function storyMonsterForScene(sceneId: string): StoryMonsterDef | undefined {
  return STORY_MONSTER_BY_SCENE.get(sceneId as StorySceneId);
}

export interface StoryMonsterPresentation {
  art: StoryMonsterDef;
  /** 기존 몬스터 템플릿 — 수치/보상/패턴/지역 권위의 원본 객체(복제·수정 금지). */
  template: MonsterDef;
}

/**
 * 장면의 스토리 외형과 기존 몬스터 템플릿을 함께 해석한다.
 * 등록되지 않은 장면이거나 템플릿이 없으면 null — 새 전투 개체를 만들지 않는다.
 */
export function resolveStoryMonsterPresentation(sceneId: string): StoryMonsterPresentation | null {
  const art = storyMonsterForScene(sceneId);
  if (!art) return null;
  const template = MONSTERS[art.baseMonsterId];
  if (!template) return null;
  return { art, template };
}
