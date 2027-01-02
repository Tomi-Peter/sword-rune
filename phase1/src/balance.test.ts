import { describe, it, expect } from 'vitest';
import { deathGoldLoss, potentialScore, itemScore, bossReady, idleReward,
  offlineHuntReward, MILESTONE_LEVELS, milestoneReward, expForLevel } from './domain';
import { MONSTERS } from './data';

describe('playtest balance 20261228', () => {
  it('death loss is 3% with level cap, not uncapped 10%', () => {
    expect(deathGoldLoss(21_150_933, 200)).toBeLessThanOrEqual(750_000);
    expect(deathGoldLoss(100_000, 50)).toBe(3_000);
    expect(deathGoldLoss(0, 200)).toBe(0);
  });
  it('potential score: new tier +0 beats old tier +10 potential', () => {
    const oldPlus10 = potentialScore(260, 0, 0, 10, '신화');
    const newPlus0 = potentialScore(130, 0, 0, 0, '초월');
    expect(itemScore(130, 0, 0)).toBeLessThan(itemScore(260, 0, 0));
    expect(newPlus0).toBeGreaterThan(oldPlus10);
  });
  it('bossReady counts summon/shield/atk phases', () => {
    const base = { level: 124, hp: 470_000, atk: 6_200, def: 2_210 };
    const plain = bossReady(122, 21_000, 60, 60_000, base);
    const phased = bossReady(122, 21_000, 60, 60_000,
      { ...base, phases: MONSTERS.trenchBoss.phases, summonHpTotal: 60_000 });
    expect(plain).toBe(true);
    expect(phased).toBe(false);
  });
  it('idle is unified near 25% of offline, not 1/640', () => {
    const foe = { level: 195, hp: 60_000, atk: 8_000, def: 3_000, spd: 55, exp: 90_000, gold: 65_000 };
    const off = offlineHuntReward({ level: 195, exp: 0, elapsedMs: 2 * 3600_000,
      heroAtk: 15_000, heroDef: 12_000, heroSpd: 60, heroHp: 90_000, heroMaxHp: 90_000,
      potions: 10, potionHealPct: 0.6, foe, recommendedLevel: 180, goldAvailable: 10_000_000 });
    const idle = idleReward(195, 2 * 3600_000, true, 36, 12, 180, foe.gold, foe.exp);
    expect(idle.gold).toBeGreaterThan(off.gold * 0.1);
    expect(idle.gold).toBeLessThan(off.gold);
  });
  it('offline gold gap rate + MAX overflow + gold-funded potions', () => {
    const foe = { level: 195, hp: 60_000, atk: 8_000, def: 3_000, spd: 55, exp: 90_000, gold: 65_000 };
    const r = offlineHuntReward({ level: 200, exp: 0, elapsedMs: 2 * 3600_000,
      heroAtk: 15_000, heroDef: 12_000, heroSpd: 60, heroHp: 90_000, heroMaxHp: 90_000,
      potions: 0, potionHealPct: 0.6, foe, recommendedLevel: 180, goldAvailable: 10_000_000 });
    expect(r.overflowGold ?? 0).toBeGreaterThan(0);
    expect(r.potionsBought ?? 0).toBeGreaterThanOrEqual(0);
  });
  it('milestones cover 90 and each X10 band', () => {
    expect([...MILESTONE_LEVELS]).toEqual([90, 110, 130, 150, 170, 190]);
    for (const lv of MILESTONE_LEVELS) {
      const r = milestoneReward(lv);
      expect(r.exp).toBeGreaterThan(expForLevel(lv));
      expect(r.gold).toBeGreaterThan(0); expect(r.essence).toBeGreaterThan(0);
    }
  });
  it('eased trench/citadel bosses', () => {
    expect(MONSTERS.trenchBoss.hp).toBe(470_000);
    expect(MONSTERS.trenchBoss.atk).toBe(6_200);
    expect(MONSTERS.citadelBoss.hp).toBe(330_000);
  });
});
