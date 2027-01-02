// Stage 13 — 몬스터 도감 1A (등재·도감 탭·페이지 목록·카드 격자·미등재 실루엣·등재 토스트).
// Spec: docs/development-plan/monster-codex/MONSTER_CODEX_SPEC_20261229.md
//   §1 도감 1페이지 = REGIONS 1개, §2 등재 규칙(counters['codex_'+id]),
//   §6 1차 대상 = Lv.100 이하 8개 지역 60종 고정 allowlist.
// 1B(완성 판정·claimedCodex·받기/보상)는 이 모듈/단계에 없다.
// 저장 스키마 변경 없음: 기존 counters(Record<string, number>)에 codex_<id> 키만 더한다. v:5 유지.
import { MONSTERS, type MonsterDef, type RegionId } from './data';

export interface CodexPage {
  regionId: RegionId;
  /** 좁은 지역 선택 버튼용 짧은 이름(페이지 헤더는 REGIONS의 전체 이름을 쓴다). */
  shortName: string;
  /** 고정 allowlist — 단순 레벨 필터가 아니다(로드맵 v2.2 13~14). */
  monsterIds: readonly string[];
}

// 지역 순서 = REGIONS 순. 8개 지역 60종(5·6·7·7·8·8·9·10).
export const CODEX_PAGES: readonly CodexPage[] = [
  { regionId: 'meadow', shortName: '초원', monsterIds: ['slime', 'shroom', 'meadowFox', 'wolf', 'boss'] },
  { regionId: 'forest', shortName: '안개숲', monsterIds: ['forestPlant', 'forestGoblin', 'forestShroom', 'forestOwl', 'forestWolf', 'forestBoss'] },
  { regionId: 'desert', shortName: '사막', monsterIds: ['desertGoblin', 'desertShroom', 'desertSkeleton', 'desertWolf', 'desertJackal', 'desertPlant', 'desertBoss'] },
  { regionId: 'snow', shortName: '설원', monsterIds: ['snowWolf', 'snowSkeleton', 'snowGoblin', 'snowHare', 'snowShroom', 'snowPlant', 'snowBoss'] },
  { regionId: 'dungeon', shortName: '던전', monsterIds: ['dungeonSkeleton', 'dungeonShroom', 'dungeonGoblin', 'dungeonWolf', 'dungeonSlime', 'dungeonMoth', 'dungeonPlant', 'dungeonBoss'] },
  { regionId: 'canyon', shortName: '협곡', monsterIds: ['canyonGoblin', 'canyonShroom', 'canyonSkeleton', 'canyonWolf', 'canyonSlime', 'canyonGoat', 'canyonPlant', 'canyonBoss'] },
  { regionId: 'ruins', shortName: '폐허', monsterIds: ['ruinsSkeleton', 'ruinsShroom', 'ruinsGoblin', 'ruinsWolf', 'ruinsSlime', 'ruinsCat', 'ruinsPlant', 'ruinsEnt', 'ruinsBoss'] },
  { regionId: 'plateau', shortName: '고원', monsterIds: ['plateauSkeleton', 'plateauShroom', 'plateauGoblin', 'plateauWolf', 'plateauSlime', 'plateauDeer', 'plateauPlant', 'plateauEnt', 'plateauGolem', 'plateauBoss'] },
];

export const CODEX_PAGE_BY_REGION: ReadonlyMap<string, CodexPage> = new Map(
  CODEX_PAGES.map(page => [page.regionId, page]),
);

export const CODEX_MONSTER_IDS: ReadonlySet<string> = new Set(
  CODEX_PAGES.flatMap(page => page.monsterIds),
);

// data.ts 정의 순(동률 level 정렬의 두 번째 기준).
const MONSTER_DEF_ORDER: ReadonlyMap<string, number> = new Map(
  Object.keys(MONSTERS).map((id, index) => [id, index]),
);

export interface CodexEntry {
  id: string;
  def: MonsterDef;
  /** 표시용 번호 '#01'~ */
  no: string;
  boss: boolean;
}

export interface CodexProgress {
  registered: number;
  total: number;
}

export interface CodexRegisterNotice {
  id: string;
  name: string;
  kills: number;
  registered: number;
  total: number;
  /** 예: '도감 등재: 이끼 슬라임 (1/5)' */
  text: string;
}

export const codexCounterKey = (monsterId: string): string => `codex_${monsterId}`;

export const isCodexMonster = (monsterId: string): boolean => CODEX_MONSTER_IDS.has(monsterId);

export function codexPage(regionId: string): CodexPage | undefined {
  return CODEX_PAGE_BY_REGION.get(regionId);
}

export function codexRegionOf(monsterId: string): RegionId | null {
  if (!CODEX_MONSTER_IDS.has(monsterId)) return null;
  return CODEX_PAGES.find(page => page.monsterIds.includes(monsterId))?.regionId ?? null;
}

/** 페이지 안 표시 순서: level 오름차순, 동률은 data.ts 정의 순. */
export function codexEntries(regionId: string): CodexEntry[] {
  const page = codexPage(regionId);
  if (!page) return [];
  const defs = page.monsterIds
    .map(id => MONSTERS[id])
    .filter((def): def is MonsterDef => !!def)
    .sort((a, b) => a.level - b.level
      || (MONSTER_DEF_ORDER.get(a.id) ?? 0) - (MONSTER_DEF_ORDER.get(b.id) ?? 0));
  return defs.map((def, index) => ({
    id: def.id,
    def,
    no: `#${String(index + 1).padStart(2, '0')}`,
    boss: !!def.boss,
  }));
}

/** counters['codex_<id>'] 누적 처치 수(등재 전 0). */
export function codexKills(counters: Record<string, number> | undefined, monsterId: string): number {
  const raw = counters?.[codexCounterKey(monsterId)];
  return typeof raw === 'number' && Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
}

export const codexRegistered = (counters: Record<string, number> | undefined, monsterId: string): boolean =>
  codexKills(counters, monsterId) >= 1;

export function codexProgress(counters: Record<string, number> | undefined, regionId: string): CodexProgress {
  const page = codexPage(regionId);
  if (!page) return { registered: 0, total: 0 };
  const total = page.monsterIds.length;
  const registered = page.monsterIds.filter(id => codexRegistered(counters, id)).length;
  return { registered, total };
}

/**
 * 전투 승리 시 처치한 몬스터 id 목록으로 도감 카운터를 올린다.
 * - 60종 allowlist 밖(소환수·Lv.100 초과 등)은 카운터를 만들지 않는다.
 * - 정예·접두사·던전·탑·현상금 등 같은 id는 같은 칸에 누적한다.
 * - 반환값: 이번 처치로 처음 등재된 id 목록(첫 등재 토스트 대상).
 */
export function recordCodexKills(counters: Record<string, number>, defeatedIds: readonly string[]): string[] {
  const newly: string[] = [];
  for (const id of defeatedIds) {
    if (!isCodexMonster(id)) continue;
    const key = codexCounterKey(id);
    const before = codexKills(counters, id);
    counters[key] = before + 1;
    if (before === 0 && !newly.includes(id)) newly.push(id);
  }
  return newly;
}

/** 첫 등재 순간 1회 토스트 문구. allowlist 밖이거나 미등재면 null. */
export function codexRegisterNotice(
  counters: Record<string, number> | undefined,
  monsterId: string,
): CodexRegisterNotice | null {
  const regionId = codexRegionOf(monsterId);
  const def = MONSTERS[monsterId];
  if (!regionId || !def) return null;
  const kills = codexKills(counters, monsterId);
  if (kills < 1) return null;
  const { registered, total } = codexProgress(counters, regionId);
  return {
    id: monsterId, name: def.name, kills, registered, total,
    text: `도감 등재: ${def.name} (${registered}/${total})`,
  };
}
