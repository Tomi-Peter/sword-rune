import { describe, it, expect } from 'vitest';
import { ITEMS, CONSUMABLES, consumableById } from './data';
import { enhanceCost, ENHANCE_TIER_MULT, maxEnhancePlus } from './domain';
import {
  ITEM_SALE_GRADE_MULT, SALE_BASE_RATE, SALE_ENHANCE_REFUND, ITEM_LEVEL_BY_SET,
  itemLevelOf, standardRegionForLevel, standardBattleGold, roundSalePrice,
  cumulativeEnhanceGold, saleBasePrice, saleEnhanceBonus, salePrice,
  sellNeedsConfirm, sellConfirmDanger, DISMANTLE_FEE_BY_TIER, dismantleGoldCost,
  potionPurchaseBlock,
} from './sell';

describe('15번 장비 단일 판매(B안) — 공식·가격', () => {
  it('등급 배율·기본 계수는 승인 스펙 값 그대로다', () => {
    expect(SALE_BASE_RATE).toBe(0.14);
    expect(SALE_ENHANCE_REFUND).toBe(0.40);
    expect(ITEM_SALE_GRADE_MULT).toEqual({
      '일반': 1.2, '희귀': 1.6, '영웅': 2.0, '전설': 2.5, '신화': 3.0, '초월': 3.8,
    });
  });

  it('아이템 레벨 = 세트 표준 지역 레벨, 세트 없는 반지는 일반 1 / 희귀 10', () => {
    expect(itemLevelOf('sword1')).toBe(1);
    expect(itemLevelOf('ring1')).toBe(1);
    expect(itemLevelOf('neck1')).toBe(1);
    expect(itemLevelOf('ring2')).toBe(10);
    expect(itemLevelOf('neck2')).toBe(10);
    expect(itemLevelOf('forestSword')).toBe(ITEM_LEVEL_BY_SET.forest);
    expect(itemLevelOf('citadelSword')).toBe(100);
    expect(itemLevelOf('transcendentSword')).toBe(200);
    expect(standardRegionForLevel(1).id).toBe('meadow');
    expect(standardRegionForLevel(10).id).toBe('forest');
    expect(standardRegionForLevel(99).id).toBe('plateau');
    expect(standardRegionForLevel(100).id).toBe('citadel');
    expect(standardRegionForLevel(200).id).toBe('temple');
  });

  it('G(Lv): 표준 지역 일반 몹 2마리 전투 평균 골드', () => {
    // 초원 일반 몹 4종(슬라임·버섯·늑대·여우) 레벨1 평균 18.5 × 2 × 1.05 = 38.85 → 39
    expect(standardBattleGold(1)).toBe(39);
    expect(standardBattleGold(20)).toBe(466);
    expect(standardBattleGold(200)).toBe(201707);
  });

  it('R10: 100 미만 1G · 1만 미만 10G · 100만 미만 100G · 이상 1000G', () => {
    expect(roundSalePrice(50)).toBe(50);
    expect(roundSalePrice(123)).toBe(120);
    expect(roundSalePrice(9996)).toBe(10000);
    expect(roundSalePrice(123456)).toBe(123500);
    expect(roundSalePrice(999999)).toBe(1000000);
    expect(roundSalePrice(1234567)).toBe(1235000);
  });

  it('기본가 = R10(G × 0.14 × 등급배율) 실제 아이템 값', () => {
    expect(saleBasePrice('sword1')).toBe(7);       // 일반 Lv1
    expect(saleBasePrice('sword2')).toBe(39);      // 희귀 Lv10
    expect(saleBasePrice('desertSword')).toBe(130); // 영웅 Lv20
    expect(saleBasePrice('abyssSword')).toBe(550); // 전설 Lv40
    expect(saleBasePrice('canyonSword')).toBe(1080); // 신화 Lv50
    expect(saleBasePrice('stormSword')).toBe(45400); // 초월 Lv160
    for (const defId of Object.keys(ITEMS)) {
      const def = ITEMS[defId];
      const raw = standardBattleGold(itemLevelOf(defId)) * SALE_BASE_RATE * ITEM_SALE_GRADE_MULT[def.grade];
      expect(saleBasePrice(defId)).toBe(roundSalePrice(raw));
      expect(salePrice(defId, 0)).toBe(saleBasePrice(defId));
    }
  });

  it('강화 보너스 = floor(누적 강화 골드 × 0.40), 누적 강화 골드는 보정된 enhanceCost 참조', () => {
    expect(saleEnhanceBonus(0, 0)).toBe(0);
    for (let p = 1; p <= 10; p++) {
      expect(saleEnhanceBonus(p, 0)).toBe(Math.floor(cumulativeEnhanceGold(p, 0) * 0.40));
    }
    // T1(성채) +3: 보정된 강화비(800 + 1150 + 1500) × 0.40
    const cum3 = enhanceCost(0, 1).gold + enhanceCost(1, 1).gold + enhanceCost(2, 1).gold;
    expect(cumulativeEnhanceGold(3, 1)).toBe(cum3);
    expect(salePrice('citadelSword', 3) - salePrice('citadelSword', 0)).toBe(Math.floor(cum3 * 0.40));
  });

  it('차익 0 보장: 모든 아이템 × +0~최대강화에서 판매(+N)-판매(+0) < 누적 강화 골드', () => {
    for (const defId of Object.keys(ITEMS)) {
      const def = ITEMS[defId];
      const tier = def.tier ?? 0;
      const max = maxEnhancePlus(def.grade);
      const base = salePrice(defId, 0);
      let prev = base;
      for (let p = 1; p <= max; p++) {
        const cum = cumulativeEnhanceGold(p, tier);
        const price = salePrice(defId, p);
        const diff = price - base;
        expect(diff).toBe(saleEnhanceBonus(p, tier));
        expect(diff).toBeLessThan(cum);
        expect(price).toBeGreaterThan(prev);
        prev = price;
      }
    }
  });
});

describe('15번 판매 확인창 기준', () => {
  it('일반·희귀 +0만 즉시 판매, 영웅 이상 또는 +1 이상은 확인창', () => {
    expect(sellNeedsConfirm('일반', 0)).toBe(false);
    expect(sellNeedsConfirm('희귀', 0)).toBe(false);
    expect(sellNeedsConfirm('영웅', 0)).toBe(true);
    expect(sellNeedsConfirm('전설', 0)).toBe(true);
    expect(sellNeedsConfirm('신화', 0)).toBe(true);
    expect(sellNeedsConfirm('초월', 0)).toBe(true);
    expect(sellNeedsConfirm('일반', 1)).toBe(true);
    expect(sellNeedsConfirm('희귀', 1)).toBe(true);
  });

  it('신화 이상 또는 +5 이상은 danger 강조', () => {
    expect(sellConfirmDanger('영웅', 0)).toBe(false);
    expect(sellConfirmDanger('전설', 4)).toBe(false);
    expect(sellConfirmDanger('영웅', 5)).toBe(true);
    expect(sellConfirmDanger('일반', 5)).toBe(true);
    expect(sellConfirmDanger('신화', 0)).toBe(true);
    expect(sellConfirmDanger('초월', 0)).toBe(true);
  });
});

describe('① 분해 골드 수수료 정합화 (단건·일괄 공용 헬퍼)', () => {
  it('티어 0은 0G — 골드 0인 초반 Lv.1도 분해가 막히지 않는다', () => {
    expect(DISMANTLE_FEE_BY_TIER[0]).toBe(0);
    for (const defId of Object.keys(ITEMS)) {
      const tier = ITEMS[defId].tier ?? 0;
      if (tier === 0) expect(dismantleGoldCost({ defId })).toBe(0);
    }
    expect(dismantleGoldCost({ defId: 'sword1' })).toBe(0);
  });

  it('티어가 오르면 수수료도 완만히 오르고 판매가를 넘지 않는다', () => {
    const byTier: number[] = [];
    for (let t = 0; t <= 6; t++) {
      const defId = Object.keys(ITEMS).find(id => (ITEMS[id].tier ?? 0) === t)!;
      const fee = dismantleGoldCost({ defId });
      byTier.push(fee);
      expect(fee).toBe(DISMANTLE_FEE_BY_TIER[t]);
      expect(fee).toBeLessThanOrEqual(saleBasePrice(defId));
    }
    expect(byTier).toEqual([0, 100, 250, 500, 1000, 2000, 4000]);
    for (let t = 1; t <= 6; t++) expect(byTier[t]).toBeGreaterThan(byTier[t - 1]);
  });

  it('강화 수치(+N)와 무관하게 같은 장비 티어면 수수료가 같다', () => {
    expect(dismantleGoldCost({ defId: 'citadelSword' })).toBe(100);
    expect(dismantleGoldCost({ defId: 'citadelArmor' })).toBe(100);
    expect(dismantleGoldCost({ defId: 'transcendentSword' })).toBe(4000);
  });
});

describe('② 정화의 물약 룬 정수 300 구매 차단', () => {
  const cleanse = consumableById('cleansePotion')!;
  it('정화의 물약은 골드 1,500 + 룬 정수 300', () => {
    expect(cleanse.price).toBe(1500);
    expect(cleanse.essencePrice).toBe(300);
    expect(cleanse.unlockLevel).toBe(120);
  });
  it('레벨·골드·룬 정수 중 부족한 항목에서 구매를 차단한다', () => {
    expect(potionPurchaseBlock(cleanse, { level: 119, gold: 99999, essence: 99999 })).toBe('locked');
    expect(potionPurchaseBlock(cleanse, { level: 120, gold: 1499, essence: 300 })).toBe('gold');
    expect(potionPurchaseBlock(cleanse, { level: 120, gold: 1500, essence: 299 })).toBe('essence');
    expect(potionPurchaseBlock(cleanse, { level: 120, gold: 1500, essence: 300 })).toBeNull();
  });
  it('정수 가격이 없는 일반 물약은 정수 0이어도 구매 가능하다', () => {
    const hp = CONSUMABLES.find(c => c.id === 'hpPotion')!;
    expect(hp.essencePrice).toBeUndefined();
    expect(potionPurchaseBlock(hp, { level: 1, gold: 60, essence: 0 })).toBeNull();
    expect(potionPurchaseBlock(hp, { level: 1, gold: 59, essence: 9999 })).toBe('gold');
  });
});

describe('③ 고원(T0) → 성채(T1) 강화비 절벽 완화', () => {
  const goldMults = ENHANCE_TIER_MULT.map(([g]) => g);
  const essMults = ENHANCE_TIER_MULT.map(([, e]) => e);

  it('T1 골드 배수는 12~25 수준이고 T0→T1 절벽(×100)이 사라졌다', () => {
    expect(goldMults[0]).toBe(1);
    expect(goldMults[1]).toBeGreaterThanOrEqual(12);
    expect(goldMults[1]).toBeLessThanOrEqual(25);
    expect(goldMults[1]).toBe(20);
  });

  it('T1→T6 골드 배수는 매끄럽게 증가한다(단계 비율 1.8~2.6)', () => {
    for (let t = 1; t <= 6; t++) expect(goldMults[t]).toBeGreaterThan(goldMults[t - 1]);
    for (let t = 2; t <= 6; t++) {
      const ratio = goldMults[t] / goldMults[t - 1];
      expect(ratio).toBeGreaterThanOrEqual(1.8);
      expect(ratio).toBeLessThanOrEqual(2.6);
    }
    expect(goldMults).toEqual([1, 20, 45, 100, 220, 480, 1050]);
  });

  it('정수 배율·최대 강화 수치는 기존 그대로(세이브 강화 수치 파괴 없음)', () => {
    expect(essMults).toEqual([1, 6, 10, 16, 26, 40, 70]);
    expect(maxEnhancePlus('신화')).toBe(10);
    expect(maxEnhancePlus('초월')).toBe(15);
    expect(enhanceCost(0, 0).gold).toBe(40);
    expect(enhanceCost(0, 1).gold).toBe(800);
    expect(enhanceCost(0, 6).gold).toBe(42000);
  });
});
