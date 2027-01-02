// Stage 13 — 몬스터 도감 1A (등재·도감 탭·페이지 목록·카드 격자·미등재 실루엣·등재 토스트).
// Spec: docs/development-plan/monster-codex/MONSTER_CODEX_SPEC_20261229.md
//   §1 도감 1페이지 = REGIONS 1개, §2 등재 규칙(counters['codex_'+id]),
//   §6 1차 대상 = Lv.100 이하 8개 지역 60종 고정 allowlist.
// 1B(2027-01-02): 완성 판정·지역별 완성 보상·중복 수령 방지(codexClaimed)·전체 60/60 플래그.
// 저장 스키마: 기존 counters(Record<string, number>)에 codex_<id> 키, codexClaimed 맵을 더한다. v:5 유지.
import { MONSTERS, REGIONS, type MonsterDef, type RegionId } from './data';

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

// ---- Stage 14 (도감 1B) — 완성 보상 ----------------------------------------
// Spec: docs/development-plan/monster-codex/MONSTER_CODEX_SPEC_20261229.md §3 표 그대로.
// 합계 골드 99,800 · 룬 정수 1,100 (8개 지역 보상의 합 = 전체 60/60 보상, 별도 추가 지급 없음).
export interface CodexReward {
  gold: number;
  essence: number;
}

export const CODEX_REWARD: Readonly<Record<string, CodexReward>> = Object.freeze({
  meadow: Object.freeze({ gold: 300, essence: 20 }),
  forest: Object.freeze({ gold: 1_500, essence: 50 }),
  desert: Object.freeze({ gold: 3_000, essence: 80 }),
  snow: Object.freeze({ gold: 5_000, essence: 100 }),
  dungeon: Object.freeze({ gold: 8_000, essence: 150 }),
  canyon: Object.freeze({ gold: 10_000, essence: 150 }),
  ruins: Object.freeze({ gold: 12_000, essence: 150 }),
  plateau: Object.freeze({ gold: 60_000, essence: 400 }),
});

export interface CodexClaimed {
  [regionId: string]: boolean;
}

/** 8개 지역 보상을 모두 수령했을 때 자동으로 기록되는 전체(60/60) 수령 플래그 키. 추가 지급은 없다. */
export const CODEX_CLAIM_ALL_KEY = 'all';

/**
 * 레거시 세이브·손상 값 방어. 기본값은 {}.
 * - undefined/null/숫자 등 -> {}
 * - 문자열 배열(구 스펙의 claimedCodex: string[] 형태) -> 각 항목 true
 * - 객체 -> 값이 정확히 true 인 키만 true
 * - 전체(all) 플래그는 8개 지역 키가 모두 true 일 때만 유지한다(지역 플래그가 기준).
 */
export function normalizeCodexClaimed(raw: unknown): CodexClaimed {
  const out: CodexClaimed = {};
  if (Array.isArray(raw)) {
    for (const k of raw) if (typeof k === 'string' && k) out[k] = true;
  } else if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (v === true) out[k] = true;
    }
  }
  const all = CODEX_PAGES.every(page => out[page.regionId] === true);
  if (all) out[CODEX_CLAIM_ALL_KEY] = true; else delete out[CODEX_CLAIM_ALL_KEY];
  return out;
}

export function codexReward(regionId: string): CodexReward | null {
  const r = CODEX_REWARD[regionId];
  return r ? { gold: r.gold, essence: r.essence } : null;
}

/** 8개 지역 보상 합계(스펙 합계 99,800G / 1,100정수 검증·표시용). */
export const CODEX_REWARD_TOTAL: Readonly<CodexReward> = Object.freeze(
  CODEX_PAGES.reduce((acc, page) => {
    const r = CODEX_REWARD[page.regionId];
    if (r) { acc.gold += r.gold; acc.essence += r.essence; }
    return acc;
  }, { gold: 0, essence: 0 }),
);

export interface CodexClaimView {
  counters?: Record<string, number>;
  codexClaimed?: CodexClaimed;
}

/** 해당 지역의 도감 칸을 전부 등재했는지(수령 여부와 무관). */
export function codexComplete(counters: Record<string, number> | undefined, regionId: string): boolean {
  const pr = codexProgress(counters, regionId);
  return pr.total > 0 && pr.registered >= pr.total;
}

export function codexRegionClaimed(claimed: CodexClaimed | undefined, regionId: string): boolean {
  return claimed?.[regionId] === true;
}

/** 지금 받을 수 있는(완성됐고 미수령인) 지역 목록 — 도감 탭 레드닷·수령 가능 판정에 사용. */
export function codexClaimableRegions(save: CodexClaimView): RegionId[] {
  return CODEX_PAGES
    .filter(page => !codexRegionClaimed(save.codexClaimed, page.regionId) && codexComplete(save.counters, page.regionId))
    .map(page => page.regionId);
}

export function codexClaimedCount(claimed: CodexClaimed | undefined): number {
  return CODEX_PAGES.filter(page => codexRegionClaimed(claimed, page.regionId)).length;
}

export function codexAllClaimed(save: CodexClaimView): boolean {
  return CODEX_PAGES.every(page => codexRegionClaimed(save.codexClaimed, page.regionId));
}

export type CodexClaimFailureReason = 'unknown-region' | 'incomplete' | 'already-claimed';

export interface CodexClaimResult {
  ok: boolean;
  regionId: string;
  reason?: CodexClaimFailureReason;
  regionName?: string;
  reward?: CodexReward;
  /** 성공 시 토스트 문구: "<지역명> 도감 완성 보상! +NG / +M정수" */
  text?: string;
  registered?: number;
  total?: number;
  claimedCount?: number;
  allClaimed?: boolean;
}

export interface CodexClaimSave extends CodexClaimView {
  gold: number;
  essence: number;
  codexClaimed?: CodexClaimed;
}

/**
 * 지역 하나의 도감 완성 보상을 수령한다(순수 함수, 성공 시에만 save 를 변경).
 * - allowlist 밖 지역·미달성(registered < total)·이미 수령(중복)은 지급 없이 거절한다.
 * - 성공: codexClaimed[regionId] = true, 그 지역 보상만큼 gold/essence 증가.
 *   마지막 8번째 지역이면 codexClaimed.all = true(60/60 수령 플래그, 추가 지급 없음).
 * - 같은 세이브를 다시 넘기거나 리로드해도 claimed 플래그 때문에 재지급되지 않는다.
 */
export function claimCodexReward(save: CodexClaimSave, regionId: string): CodexClaimResult {
  const page = codexPage(regionId);
  const region = REGIONS.find(r => r.id === regionId);
  const reward = CODEX_REWARD[regionId];
  const progress = codexProgress(save.counters, regionId);
  if (!page || !region || !reward) {
    return { ok: false, regionId, reason: 'unknown-region', registered: progress.registered, total: progress.total };
  }
  const claimed = save.codexClaimed ?? (save.codexClaimed = {});
  if (claimed[regionId] === true) {
    return { ok: false, regionId, reason: 'already-claimed', regionName: region.name, reward: { ...reward },
      registered: progress.registered, total: progress.total, claimedCount: codexClaimedCount(claimed), allClaimed: codexAllClaimed(save) };
  }
  if (progress.total <= 0 || progress.registered < progress.total) {
    return { ok: false, regionId, reason: 'incomplete', regionName: region.name, reward: { ...reward },
      registered: progress.registered, total: progress.total, claimedCount: codexClaimedCount(claimed), allClaimed: codexAllClaimed(save) };
  }
  const gold = Math.max(0, Math.floor(reward.gold));
  const essence = Math.max(0, Math.floor(reward.essence));
  claimed[regionId] = true;
  const allClaimed = codexAllClaimed(save);
  if (allClaimed) claimed[CODEX_CLAIM_ALL_KEY] = true;
  save.gold = Math.floor(save.gold) + gold;
  save.essence = Math.floor(save.essence) + essence;
  return {
    ok: true, regionId, regionName: region.name, reward: { gold, essence },
    text: `${region.name} 도감 완성 보상! +${gold.toLocaleString()}G / +${essence.toLocaleString()}정수`,
    registered: progress.registered, total: progress.total,
    claimedCount: codexClaimedCount(claimed), allClaimed,
  };
}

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
