// 15번 경제: 장비 단일 판매(B안) · 분해 수수료 · 물약 구매 정합성 순수 함수.
// No Phaser / DOM dependency so every rule is unit-testable.
import { ITEMS, MONSTERS, REGIONS, type ConsumableDef } from './data';
import {
  enhanceCost, regionLevelCapOf, scaledMonsterStats,
} from './domain';

// ---------- 장비 단일 판매 (B안, 2027-01-01 승인) ----------
// 기본가 = R10( G(Lv) × 0.14 × 등급배율 ), 강화 보너스 = floor(누적 강화 골드 × 0.40)
// G(Lv) = 아이템 레벨 표준 지역의 일반 몹 2마리 전투 평균 골드.
export const SALE_BASE_RATE = 0.14;
export const SALE_ENHANCE_REFUND = 0.40;
export const ITEM_SALE_GRADE_MULT: Record<string, number> = {
  '일반': 1.2, '희귀': 1.6, '영웅': 2.0, '전설': 2.5, '신화': 3.0, '초월': 3.8,
};

// 아이템 레벨 = 소속 세트의 표준 지역 레벨. 세트 없는 반지/목걸이는
// 일반 Lv.1(이슬 반지·꽃 목걸이), 희귀 Lv.10(룬 반지·등대 목걸이)로 본다.
export const ITEM_LEVEL_BY_SET: Record<string, number> = {
  meadow: 1, dawn: 10, forest: 10, desert: 20, snow: 30, abyss: 40, canyon: 50,
  ruins: 60, plateau: 70, citadel: 100, trench: 120, forge: 140, storm: 160,
  temple: 180, transcendent: 200,
};

export function itemLevelOf(defId: string): number {
  const def = ITEMS[defId];
  if (!def) return 1;
  if (def.setId && ITEM_LEVEL_BY_SET[def.setId] != null) return ITEM_LEVEL_BY_SET[def.setId];
  return def.grade === '일반' ? 1 : 10;
}

export function standardRegionForLevel(level: number): typeof REGIONS[number] {
  const lv = Math.max(1, Math.floor(level));
  let best = REGIONS[0];
  for (const r of REGIONS) if (r.recommendedLevel <= lv) best = r;
  return best;
}

// G(Lv): 표준 지역 일반 몹의 현재 레벨 스케일링 기준 평균 골드 × 2마리 ×
// rollDrop 골드 배율 평균(0.8~1.3 → 1.05). 초원 일반 몹은 regionId 가 비어
// 있어도 초원 소속으로 센다.
export function standardBattleGold(level: number): number {
  const lv = Math.max(1, Math.floor(level));
  const region = standardRegionForLevel(lv);
  const cap = regionLevelCapOf(region);
  const normals = Object.values(MONSTERS).filter(m => !m.boss && (m.regionId ?? 'meadow') === region.id);
  if (!normals.length) return 0;
  const total = normals.reduce((a, m) => a + scaledMonsterStats(m, lv, cap, region.scale).gold, 0);
  const avg = total / normals.length;
  return Math.round(2 * avg * 1.05);
}

// R10: <100 → 1G, <10,000 → 10G, <1,000,000 → 100G, >=1,000,000 → 1,000G.
export function roundSalePrice(value: number): number {
  const v = Math.max(0, value);
  const step = v < 100 ? 1 : v < 10000 ? 10 : v < 1000000 ? 100 : 1000;
  return Math.round(v / step) * step;
}

export function cumulativeEnhanceGold(plus: number, tier = 0): number {
  const n = Math.max(0, Math.floor(plus));
  let sum = 0;
  for (let p = 0; p < n; p++) sum += enhanceCost(p, tier).gold;
  return sum;
}

export function saleBasePrice(defId: string): number {
  const def = ITEMS[defId];
  if (!def) return 0;
  const mult = ITEM_SALE_GRADE_MULT[def.grade] ?? 1.2;
  return roundSalePrice(standardBattleGold(itemLevelOf(defId)) * SALE_BASE_RATE * mult);
}

export function saleEnhanceBonus(plus: number, tier = 0): number {
  return Math.floor(cumulativeEnhanceGold(plus, tier) * SALE_ENHANCE_REFUND);
}

// 판매가 = 기본가(R10 반영) + 강화 보너스.
// 강화 보너스가 누적 강화 골드의 40% 이므로 모든 (티어, +N)에서
// 판매(+N) - 판매(+0) = floor(누적 × 0.40) < 누적 강화 골드 (N>=1) 가 보장된다.
export function salePrice(defId: string, plus = 0): number {
  const def = ITEMS[defId];
  if (!def) return 0;
  const p = Math.max(0, Math.floor(plus));
  return saleBasePrice(defId) + saleEnhanceBonus(p, def.tier ?? 0);
}

const GRADE_RANK: Record<string, number> = {
  '일반': 0, '희귀': 1, '영웅': 2, '전설': 3, '신화': 4, '초월': 5,
};

// 확인창: 영웅 이상 또는 +1 이상. 일반·희귀 +0 만 즉시 판매.
export function sellNeedsConfirm(grade: string, plus: number): boolean {
  return (GRADE_RANK[grade] ?? 0) >= 2 || Math.floor(plus) >= 1;
}

// danger(빨강) 강조: 신화 이상 또는 +5 이상.
export function sellConfirmDanger(grade: string, plus: number): boolean {
  return (GRADE_RANK[grade] ?? 0) >= 4 || Math.floor(plus) >= 5;
}

// ---------- ① 분해 골드 수수료 (단건·일괄 공용) ----------
// 기존: 단건 0G / 일괄 1,000G·개 로 규칙이 달랐다. 티어 연동 수수료 하나로 통일한다.
// T0(초반 Lv.1~70 장비)은 0G — 골드 0인 초반에도 분해가 영구히 막히지 않는다.
// T1 이상은 티어에 따라 완만히 오르며, 판매가 대비 수십 %를 넘지 않는 선이다.
export const DISMANTLE_FEE_BY_TIER = [0, 100, 250, 500, 1000, 2000, 4000] as const;

export function dismantleGoldCost(item: { defId: string }): number {
  const tier = ITEMS[item?.defId]?.tier ?? 0;
  return DISMANTLE_FEE_BY_TIER[Math.max(0, Math.min(6, Math.floor(tier)))];
}

// ---------- ② 물약 구매 확인 (정화의 물약 룬 정수 300) ----------
export type PotionPurchaseBlock = 'locked' | 'gold' | 'essence' | null;

export function potionPurchaseBlock(
  def: ConsumableDef,
  ctx: { level: number; gold: number; essence: number },
): PotionPurchaseBlock {
  if (ctx.level < def.unlockLevel) return 'locked';
  if (ctx.gold < def.price) return 'gold';
  const essencePrice = def.essencePrice ?? 0;
  if (essencePrice > 0 && ctx.essence < essencePrice) return 'essence';
  return null;
}
