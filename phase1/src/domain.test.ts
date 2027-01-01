import { describe, it, expect } from 'vitest';
import { heroStats, expForLevel, gainExp, makeRng, calcDamage, atbAdvance, atbReady, combatPower, rollDrop, companionUnlocked, regionEntryAllowed, questVisible, visibleWithNextLocked, potionRestore, potionUsable, rollPotionDrop, autoPotionShouldUse, reviveStats, bossReady, awakenedSkillMult } from './domain';

describe('stats', () => {
  it('scales with level and equipment', () => {
    const a = heroStats(1), b = heroStats(5, 13, 11);
    expect(b.maxHp).toBeGreaterThan(a.maxHp);
    expect(b.atk).toBe(18 + 16 + 13);
    expect(combatPower(b)).toBeGreaterThan(combatPower(a));
  });
});
describe('exp', () => {
  it('levels up and carries remainder', () => {
    const need = expForLevel(1);
    const r = gainExp(1, 0, need + 10);
    expect(r.level).toBe(2); expect(r.exp).toBe(10); expect(r.levelsGained).toBe(1);
  });
  it('multi level', () => {
    const r = gainExp(1, 0, expForLevel(1) + expForLevel(2) + 5);
    expect(r.level).toBe(3);
  });
});
describe('damage', () => {
  it('seeded rng is reproducible', () => {
    const a = calcDamage(30, 5, 1, 0.15, 1.8, makeRng(42));
    const b = calcDamage(30, 5, 1, 0.15, 1.8, makeRng(42));
    expect(a).toEqual(b); expect(a.damage).toBeGreaterThan(0);
  });
  it('skill multiplier increases damage, defense reduces it', () => {
    const base = calcDamage(30, 0, 1, 0, 1.8, makeRng(7)).damage;
    const skill = calcDamage(30, 0, 2.1, 0, 1.8, makeRng(7)).damage;
    const defended = calcDamage(30, 40, 1, 0, 1.8, makeRng(7)).damage;
    expect(skill).toBeGreaterThan(base); expect(defended).toBeLessThan(base);
  });
  it('boss does not two-shot a level 3 hero (balance guard)', () => {
    const hero = heroStats(3);
    let worst = 0;
    for (let seed = 1; seed <= 50; seed++) {
      worst = Math.max(worst, calcDamage(24, hero.def, 1.3, 0.1, 1.6, makeRng(seed)).damage);
    }
    expect(worst * 2).toBeLessThan(hero.maxHp);
  });
});
describe('atb', () => {
  it('fills by speed and caps at 100', () => {
    expect(atbAdvance(0, 62, 1)).toBeCloseTo(34.1);
    expect(atbAdvance(99, 62, 10)).toBe(100);
    expect(atbReady(100)).toBe(true); expect(atbReady(99)).toBe(false);
  });
});
describe('drop', () => {
  it('gold in range, item from pool or null', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const d = rollDrop(20, 40, makeRng(seed), ['sword1']);
      expect(d.gold).toBeGreaterThanOrEqual(16); expect(d.gold).toBeLessThanOrEqual(26);
      expect([null, 'sword1']).toContain(d.itemId);
    }
  });
});

import { classStats, skillPointsForLevel, skillMultAtLevel, enhancedStat, enhanceCost,
  decomposeYield, setBonusFor, companionStats, idleReward, NO_PASSIVE } from './domain';

describe('phase2 classes', () => {
  const guardian = { hpMult: 1.35, mpMult: 0.9, atkMult: 0.88, defMult: 1.5, spdAdd: -6, critAdd: 0 };
  const archer = { hpMult: 0.92, mpMult: 1.1, atkMult: 1.05, defMult: 0.9, spdAdd: 12, critAdd: 0.12 };
  it('guardian is tankier, archer crits and is faster', () => {
    const g = classStats(5, guardian, { atk: 0, def: 0, hp: 0 }, NO_PASSIVE, false, { atkPct: 0, hpPct: 0, defPct: 0 });
    const a = classStats(5, archer, { atk: 0, def: 0, hp: 0 }, NO_PASSIVE, false, { atkPct: 0, hpPct: 0, defPct: 0 });
    expect(g.maxHp).toBeGreaterThan(a.maxHp); expect(g.def).toBeGreaterThan(a.def);
    expect(a.critRate).toBeGreaterThan(g.critRate); expect(a.spd).toBeGreaterThan(g.spd);
  });
  it('advancement and passives raise stats', () => {
    const base = classStats(5, guardian, { atk: 10, def: 5, hp: 20 }, NO_PASSIVE, false, { atkPct: 0, hpPct: 0, defPct: 0 });
    const adv = classStats(5, guardian, { atk: 10, def: 5, hp: 20 },
      { atkPct: 0.12, hpPct: 0.2, defPct: 0.2, critAdd: 0, spdAdd: 0 }, true, { atkPct: 0.1, hpPct: 0.18, defPct: 0.1 });
    expect(adv.atk).toBeGreaterThan(base.atk); expect(adv.maxHp).toBeGreaterThan(base.maxHp);
  });
});
describe('phase2 skills', () => {
  it('points and level scaling', () => {
    expect(skillPointsForLevel(1)).toBe(6); expect(skillPointsForLevel(6)).toBe(16);
    expect(skillMultAtLevel(2, 1)).toBe(2); expect(skillMultAtLevel(2, 3)).toBeCloseTo(2.72);
  });
});
describe('phase2 equipment', () => {
  it('enhance, decompose, set bonus', () => {
    expect(enhancedStat(10, 5)).toBe(16);
    expect(enhanceCost(0).gold).toBe(40); expect(enhanceCost(3).essence).toBe(8);
    expect(decomposeYield('희귀', 2)).toBeGreaterThan(decomposeYield('일반', 0));
    expect(setBonusFor({ dawn: 4 }).hpPct).toBeCloseTo(0.18);
    expect(setBonusFor({ meadow: 2 }).atkPct).toBeCloseTo(0.05);
    expect(setBonusFor({}).atkPct).toBe(0);
  });
});
describe('phase2 companions and idle', () => {
  it('companion scales with level and plus', () => {
    const a = companionStats(3, 0.8, 0.55, 0.8, 58, 0);
    const b = companionStats(3, 0.8, 0.55, 0.8, 58, 3);
    expect(b.maxHp).toBeGreaterThan(a.maxHp); expect(b.atk).toBeGreaterThan(a.atk);
  });
  it('idle reward caps at 36h and lighthouse doubles', () => {
    const oneHour = idleReward(3, 3600_000, false);
    const lit = idleReward(3, 3600_000, true);
    expect(lit.gold).toBeGreaterThan(oneHour.gold);
    const capped = idleReward(3, 100 * 3600_000, false);
    expect(capped.minutes).toBe(36 * 60);
    expect(idleReward(3, 30_000, false).minutes).toBe(0);
  });
});


import { unlockedRegions, questReady, dailyKey, isNewDaily, eliteStats, dungeonReward,
  buildPresetOrder, specializationBonus } from './domain';

describe('phase3 regions and quests', () => {
  it('unlocks regions in story order only', () => {
    expect(unlockedRegions(false, {})).toEqual(['meadow']);
    expect(unlockedRegions(true, {})).toEqual(['meadow', 'forest']);
    expect(unlockedRegions(true, { forest: true, snow: true })).toEqual(['meadow', 'forest', 'desert']);
    expect(unlockedRegions(true, { forest: true, desert: true, snow: true }))
      .toEqual(['meadow', 'forest', 'desert', 'snow', 'dungeon']);
  });
  it('quest claim is gated by goal and claimed flag', () => {
    expect(questReady(2, 3, false)).toBe(false);
    expect(questReady(3, 3, false)).toBe(true);
    expect(questReady(99, 3, true)).toBe(false);
  });
  it('daily key resets at 00:00 KST regardless of device timezone', () => {
    // 2026-12-26 23:59:59 KST = 14:59:59 UTC; +1s crosses into 12-27 KST.
    const before = new Date(Date.UTC(2026, 11, 26, 14, 59, 59));
    const after = new Date(Date.UTC(2026, 11, 26, 15, 0, 0));
    expect(dailyKey(before)).toBe('2026-12-26');
    expect(dailyKey(after)).toBe('2026-12-27');
    expect(isNewDaily('2026-12-26', before)).toBe(false);
    expect(isNewDaily('2026-12-26', after)).toBe(true);
    // 05:00 KST is not a second reset boundary.
    expect(dailyKey(new Date(Date.UTC(2026, 11, 26, 19, 59, 59)))).toBe('2026-12-27');
    expect(dailyKey(new Date(Date.UTC(2026, 11, 26, 20, 0, 0)))).toBe('2026-12-27');
  });
});
describe('phase3 dungeon, elite, builds', () => {
  it('elite and dungeon rewards scale', () => {
    const e = eliteStats({ hp: 100, atk: 20, def: 10, exp: 50, gold: 30 });
    expect(e.hp).toBe(180); expect(e.exp).toBe(100);
    expect(dungeonReward(0).gold).toBeGreaterThan(dungeonReward(2).gold); // GP-007 first-clear bonus
  });
  it('build presets prioritize different skills', () => {
    const ids = ['aoe', 'single', 'sustain', 'advanced'];
    expect(buildPresetOrder('single', ids)[0]).toBe('single');
    expect(buildPresetOrder('aoe', ids)[0]).toBe('aoe');
    expect(buildPresetOrder('survival', ids)[0]).toBe('sustain');
    expect(specializationBonus('assault').atkPct).toBeGreaterThan(0);
    expect(specializationBonus('guard').hpPct).toBeGreaterThan(0);
    expect(specializationBonus(null).atkPct).toBe(0);
  });
  it('new set tiers and second advancement raise stats', () => {
    expect(setBonusFor({ abyss: 4 }).atkPct).toBeCloseTo(0.28);
    expect(setBonusFor({ forest: 2, snow: 4 }).hpPct).toBeCloseTo(0.30);
    const cls = { hpMult: 1, mpMult: 1, atkMult: 1.1, defMult: 1, spdAdd: 4, critAdd: 0.05 };
    const a = classStats(12, cls, { atk: 40, def: 30, hp: 120 }, NO_PASSIVE, true, setBonusFor({ snow: 4 }));
    const b = classStats(12, cls, { atk: 40, def: 30, hp: 120 }, NO_PASSIVE, true, setBonusFor({ snow: 4 }),
      true, specializationBonus('assault'));
    expect(b.atk).toBeGreaterThan(a.atk); expect(b.maxHp).toBeGreaterThan(a.maxHp);
  });
  it('region bosses do not two-shot a geared hero at recommended level', () => {
    // recommended level / boss atk / approximate geared defense from region set progression
    const cases: Array<[number, number, number]> = [[5, 38, 28], [8, 54, 42], [11, 74, 58], [14, 102, 78]];
    for (const [lv, bossAtk, def] of cases) {
      const hero = heroStats(lv, 0, def - (6 + (lv - 1) * 2));
      let worst = 0;
      for (let seed = 1; seed <= 60; seed++) {
        worst = Math.max(worst, calcDamage(bossAtk * 1.25, hero.def, 1.35, 0.08, 1.6, makeRng(seed)).damage);
      }
      expect(worst * 2).toBeLessThan(hero.maxHp + 220); // region set HP included in geared play
    }
  });
});

import { dungeonFloorReward, dungeonFinalReward, endlessFloorMult, autoHuntShouldStop, estimateTtk, DUNGEON_FLOOR_COUNT } from './domain';
describe('phase6.9', () => {
  it('dungeon floors and rewards scale', () => {
    expect(DUNGEON_FLOOR_COUNT).toBe(5);
    expect(dungeonFloorReward(5, 1).gold).toBeGreaterThan(dungeonFloorReward(1, 0).gold);
    expect(dungeonFinalReward(1, 0).gold).toBeGreaterThan(dungeonFinalReward(0, 0).gold);
    expect(endlessFloorMult(6)).toBeGreaterThan(endlessFloorMult(1));
  });
  it('auto hunt stop and ttk', () => {
    expect(autoHuntShouldStop(0.2)).toBe(true);
    expect(autoHuntShouldStop(0.8)).toBe(false);
    expect(estimateTtk(50, 10, 200, 70)).toBeGreaterThan(0);
    expect(estimateTtk(100, 10, 200, 70)).toBeLessThan(estimateTtk(50, 10, 200, 70));
  });
});

import { expRateForLevelGap, adjustedExp, dungeonRecommendedLevel } from './domain';
describe('GP-007/QA-041 exp balance', () => {
  it('level-gap penalty table', () => {
    expect(expRateForLevelGap(14, 14)).toBe(1);
    expect(expRateForLevelGap(17, 14)).toBe(1);
    expect(expRateForLevelGap(21, 14)).toBe(0.8);
    expect(expRateForLevelGap(26, 14)).toBe(0.5);
    expect(expRateForLevelGap(33, 14)).toBe(0.2);
    expect(expRateForLevelGap(43, 14)).toBe(0.05);
    expect(expRateForLevelGap(50, 14)).toBe(0.01);
    expect(adjustedExp(1000, 50, 27)).toBe(50); // screenshot sim: Lv50 vs Lv27 = 5%
    expect(adjustedExp(34, 40, 1)).toBe(1);
  });
  it('dungeon first/repeat fixed, no cumulative growth, penalty by floor/diff', () => {
    expect(dungeonReward(0).exp).toBeGreaterThan(dungeonReward(1).exp);
    expect(dungeonReward(50)).toEqual(dungeonReward(1));
    expect(dungeonRecommendedLevel(5, 0)).toBe(44);
    expect(dungeonRecommendedLevel(5, 3)).toBe(68);
    expect(dungeonFinalReward(0, 1, 60).exp).toBeLessThan(dungeonFinalReward(0, 1, 44).exp);
    expect(dungeonFloorReward(1, 0, 60).exp).toBeLessThan(dungeonFloorReward(1, 0, 40).exp);
  });
  it('idle exp anchored to content level, not hero level', () => {
    const atContent = idleReward(14, 3600_000, false, 36, 4, 14);
    const overleveled = idleReward(40, 3600_000, false, 36, 4, 14);
    expect(overleveled.exp).toBeLessThan(atContent.exp * 0.1);
    expect(overleveled.gold).toBe(atContent.gold);
  });
});

import { REGIONS, MONSTERS, ITEMS, REGION_DROPS, QUESTS, regionAtY } from './data';
describe('END-001 phase8 canyon region', () => {
  it('unlocks only after dungeon boss, old saves keep prior regions', () => {
    const before = { forest: true, desert: true, snow: true };
    expect(unlockedRegions(true, before)).not.toContain('canyon');
    expect(unlockedRegions(true, { ...before, dungeon: true })).toContain('canyon');
    expect(unlockedRegions(false, {})).toEqual(['meadow']);
  });
  it('region data is complete and ordered', () => {
    const canyon = REGIONS.find(r => r.id === 'canyon')!;
    expect(canyon.id).toBe('canyon');
    expect(canyon.recommendedLevel).toBe(50);
    expect(regionAtY(canyon.entrance.y).id).toBe('canyon');
    expect(MONSTERS[canyon.bossId].level).toBe(54);
    for (const id of REGION_DROPS.canyon.boss) expect(ITEMS[id].grade).toBe('신화');
    expect(QUESTS.some(q => q.counter === 'boss_canyon')).toBe(true);
  });
  it('canyon set bonus and mythic decompose', () => {
    const b = setBonusFor({ canyon: 4 });
    expect(b.atkPct).toBeCloseTo(0.36); expect(b.hpPct).toBeCloseTo(0.50);
    expect(decomposeYield('신화', 0)).toBeGreaterThan(decomposeYield('전설', 0));
  });
});

describe('END-001 phase8 ruins region', () => {
  it('unlocks only after canyon boss', () => {
    const before = { forest: true, desert: true, snow: true, dungeon: true };
    expect(unlockedRegions(true, before)).not.toContain('ruins');
    expect(unlockedRegions(true, { ...before, canyon: true })).toContain('ruins');
  });
  it('region data complete, Lv.60 band', () => {
    const ruins = REGIONS.find(r => r.id === 'ruins')!;
    expect(ruins.id).toBe('ruins');
    expect(ruins.recommendedLevel).toBe(60);
    expect(regionAtY(ruins.entrance.y).id).toBe('ruins');
    expect(MONSTERS[ruins.bossId].level).toBe(64);
    for (const id of REGION_DROPS.ruins.boss) expect(ITEMS[id].grade).toBe('신화');
    expect(QUESTS.some(q => q.counter === 'boss_ruins')).toBe(true);
    const b = setBonusFor({ ruins: 4 });
    expect(b.atkPct).toBeCloseTo(0.44); expect(b.hpPct).toBeCloseTo(0.60);
  });
});

describe('GP-007 companion unlock', () => {
  it('gates ria 10 / somi 20 / kai 30, legacy recruited stays', () => {
    expect(companionUnlocked(9,10,false)).toBe(false);
    expect(companionUnlocked(10,10,false)).toBe(true);
    expect(companionUnlocked(19,20,false)).toBe(false);
    expect(companionUnlocked(20,20,false)).toBe(true);
    expect(companionUnlocked(29,30,false)).toBe(false);
    expect(companionUnlocked(30,30,false)).toBe(true);
    expect(companionUnlocked(1,30,true)).toBe(true);
    expect(regionEntryAllowed(19,40)).toBe(false);
    expect(regionEntryAllowed(39,40)).toBe(false);
    expect(regionEntryAllowed(40,40)).toBe(true);
    expect(regionEntryAllowed(1,1)).toBe(true);
  });
});

describe('progressive list reveal', () => {
  it('hides future quests until level/region unlock, keeps claimed/progress', () => {
    expect(questVisible(20, 10, false, 0, true)).toBe(false);
    expect(questVisible(20, 20, false, 0, true)).toBe(true);
    expect(questVisible(1, 60, false, 0, false)).toBe(false); // main: region locked
    expect(questVisible(1, 5, false, 0, true)).toBe(true);
    expect(questVisible(60, 1, true, 0, false)).toBe(true);
    expect(questVisible(60, 1, false, 1, false)).toBe(true);
  });
  it('shows unlocked plus only the next locked entry', () => {
    expect(visibleWithNextLocked([1,2,3,4], n => n <= 2)).toEqual([1,2,3]);
    expect(visibleWithNextLocked([1,2,3], () => false)).toEqual([1]);
    expect(visibleWithNextLocked([1,2], () => true)).toEqual([1,2]);
  });
});

describe('potions and revive (ROADMAP 2.6)', () => {
  it('restores percent of max and respects cooldown/count/full', () => {
    expect(potionRestore(1000, 0.35)).toBe(350);
    expect(potionUsable(1, 0, 100, 500, 1000)).toBe(true);
    expect(potionUsable(0, 0, 100, 500, 1000)).toBe(false);
    expect(potionUsable(1, 200, 100, 500, 1000)).toBe(false);
    expect(potionUsable(1, 0, 100, 1000, 1000)).toBe(false);
  });
  it('drops potions, boss guaranteed best tier', () => {
    expect(rollPotionDrop(() => 0.03, false, 1)).toBe('hpPotion');
    expect(rollPotionDrop(() => 0.9, false, 1)).toBeNull();
    expect(rollPotionDrop(() => 0.9, true, 25)).toBe('hpPotionL');
    expect(rollPotionDrop(() => 0.9, true, 10)).toBe('hpPotion');
  });
  it('auto potion only under threshold with stock and no cooldown', () => {
    expect(autoPotionShouldUse(true, 0.3, 1, 0, 100)).toBe(true);
    expect(autoPotionShouldUse(true, 0.5, 1, 0, 100)).toBe(false);
    expect(autoPotionShouldUse(false, 0.3, 1, 0, 100)).toBe(false);
    expect(autoPotionShouldUse(true, 0.3, 0, 0, 100)).toBe(false);
  });
  it('revives at full HP/MP', () => {
    expect(reviveStats(1234, 200)).toEqual({ hp: 1234, mp: 200 });
  });
  it('boss readiness gates auto-hunt farming', () => {
    const boss = { level: 13, hp: 2500, atk: 79, def: 25 };
    expect(bossReady(5, 40, 70, 300, boss)).toBe(false);
    expect(bossReady(13, 200, 90, 900, boss)).toBe(true);
  });
});

describe('meadow pacing (boss quest around Lv.9)', () => {
  it('hunt goal + rewards reach boss at Lv.8-9 and forest gate Lv.10', async () => {
    const { MONSTERS, HUNT_GOAL, LIGHTHOUSE_EXP } = await import('./data');
    const { adjustedExp } = await import('./domain');
    let lv = 1, e = 0;
    const mobs = [MONSTERS.slime, MONSTERS.shroom, MONSTERS.wolf];
    for (let i = 0; i < HUNT_GOAL; i++) {
      const m = mobs[i % mobs.length];
      const r = gainExp(lv, e, adjustedExp(m.exp, lv, m.level)); lv = r.level; e = r.exp;
    }
    expect(lv).toBeGreaterThanOrEqual(4); // x5 early curve: boss quest opens, auto-farm to readiness
    expect(MONSTERS.boss.level).toBe(9);
    let r = gainExp(lv, e, 500 + 350); lv = r.level; e = r.exp; // sub + daily
    r = gainExp(lv, e, MONSTERS.boss.exp); lv = r.level; e = r.exp;
    expect(lv).toBeGreaterThanOrEqual(5); // boss kill
    r = gainExp(lv, e, LIGHTHOUSE_EXP);
    expect(r.level).toBeGreaterThanOrEqual(7); // lighthouse jump; expedition chain covers to Lv.10
  });
});

import { regionLevelCap, scaledMonsterLevel, scaledMonsterStats } from './domain';
describe('monster level scaling with region cap (r95)', () => {
  const slime = { level: 1, hp: 55, atk: 11, def: 2, exp: 95, gold: 14 };
  it('caps are the region range ends', () => {
    expect(regionLevelCap(1)).toBe(10);
    expect(regionLevelCap(10)).toBe(20);
    expect(regionLevelCap(60)).toBe(70);
  });
  it('scales up to hero level but never past the cap or below base', () => {
    expect(scaledMonsterLevel(1, 5, 10)).toBe(5);
    expect(scaledMonsterLevel(1, 30, 10)).toBe(10);
    expect(scaledMonsterLevel(10, 3, 20)).toBe(10);
    const at5 = scaledMonsterStats(slime, 5, 10);
    expect(at5.level).toBe(5);
    expect(at5.hp).toBe(Math.round(55 * (1 + 0.16 * 4)));
    expect(at5.atk).toBe(Math.round(11 * (1 + 0.10 * 4)));
    const capped = scaledMonsterStats(slime, 99, 10);
    expect(capped.level).toBe(10);
    expect(capped.hp).toBe(Math.round(55 * (1 + 0.16 * 9)));
    expect(scaledMonsterStats(slime, 1, 10)).toBe(slime);
  });
  it('bosses scale at half rate', () => {
    const boss = { level: 9, hp: 1150, atk: 38, def: 12, exp: 850, gold: 420, boss: true };
    const s = scaledMonsterStats(boss, 10, 10);
    expect(s.level).toBe(10);
    expect(s.hp).toBe(Math.round(1150 * (1 + 0.16 * 0.5)));
  });
});

import { QUESTS as ALL_QUESTS, REGIONS as ALL_REGIONS, expeditionGapExp } from './data';
describe('expedition chain pacing (r95)', () => {
  it('every region after meadow has a 4-step chain covering its chainRate of the gap', () => {
    for (const region of ALL_REGIONS.slice(1)) {
      const chain = ALL_QUESTS.filter(q => q.id.startsWith(`exp_${region.id}_`));
      expect(chain.length).toBe(4);
      const total = chain.reduce((a, q) => a + q.exp, 0);
      expect(Math.abs(total - expeditionGapExp(region.recommendedLevel) * (region.chainRate ?? 0.65))).toBeLessThan(4);
      expect(chain.map(q => q.counter)).toEqual([
        `kills_${region.id}`, `elite_${region.id}`, `explore_${region.id}`, `kills_${region.id}`]);
    }
  });
  it('gap exp matches the level curve', () => {
    let expected = 0;
    for (let l = 13; l < 20; l++) expected += expForLevel(l);
    expect(expeditionGapExp(10)).toBe(expected);
  });
});

import { skillTreeBranch, skillTreeTier, skillTreePrereq, skillTreePrereqs, skillTreeCell } from './domain';
describe('r116 skill tree spec DAG 25-node', () => {
  it('diamond/bottleneck rows 1-2-3-1-3-2-3-1-3-2-3-1, multi prereqs', () => {
    expect(skillTreeTier('active', 1)).toBe(0);
    expect(skillTreeTier('active', 0)).toBe(1);
    expect(skillTreeTier('passive', 2)).toBe(2);
    expect(skillTreeTier('passive', 5)).toBe(3);
    expect(skillTreeTier('passive', 3)).toBe(4);
    expect(skillTreeTier('active', 4)).toBe(6);
    expect(skillTreeTier('active', 5)).toBe(7);
    expect(skillTreeTier('active', 7)).toBe(10);
    expect(skillTreeTier('active', 3)).toBe(11);
    expect(skillTreeCell('passive', 0).col).toBe(-1);
    expect(skillTreeCell('active', 0).col).toBe(-0.5);
    expect(skillTreePrereq('active', 1)).toBeNull();
    expect(skillTreePrereqs('passive', 2)).toEqual([
      { kind: 'active', index: 0 }, { kind: 'active', index: 2 }]);
    expect(skillTreePrereqs('passive', 5)).toHaveLength(3);
    expect(skillTreePrereqs('active', 3)).toEqual([
      { kind: 'passive', index: 15 }, { kind: 'active', index: 7 },
      { kind: 'passive', index: 16 }]);
    expect(skillTreeBranch('passive', 3)).toBe(0);
    expect(skillTreeBranch('passive', 4)).toBe(2);
    expect(skillTreeBranch('active', 3)).toBe(1);
    // every edge joins adjacent rows, 25 cells, rows hold 1..3 nodes
    const cells = [...Array(8)].map((_, i) => skillTreeCell('active', i))
      .concat([...Array(17)].map((_, i) => skillTreeCell('passive', i)));
    expect(cells).toHaveLength(25);
    for (let r = 0; r < 12; r++) {
      const n = cells.filter(c => c.row === r).length;
      expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(3);
    }
  });
});

describe('END-001 phase8 plateau region + awakening', () => {
  it('unlocks only after ruins boss, legacy saves auto-access', () => {
    const before = { forest: true, desert: true, snow: true, dungeon: true, canyon: true };
    expect(unlockedRegions(true, before)).not.toContain('plateau');
    expect(unlockedRegions(true, { ...before, ruins: true })).toContain('plateau');
  });
  it('region data complete, Lv.70 band, 9 monster types (r125 +1)', () => {
    const plateau = REGIONS.find(r => r.id === 'plateau')!;
    expect(plateau.recommendedLevel).toBe(70);
    expect(regionAtY(plateau.entrance.y).id).toBe('plateau');
    expect(MONSTERS[plateau.bossId].level).toBe(74);
    const types = Object.values(MONSTERS).filter(m => m.regionId === 'plateau' && !m.boss);
    expect(types.length).toBe(9);
    for (const id of REGION_DROPS.plateau.boss) expect(ITEMS[id].grade).toBe('신화');
    expect(QUESTS.some(q => q.counter === 'boss_plateau')).toBe(true);
    expect(QUESTS.some(q => q.id === 'exp_plateau_1')).toBe(true);
    const b = setBonusFor({ plateau: 4 });
    expect(b.atkPct).toBeCloseTo(0.52); expect(b.hpPct).toBeCloseTo(0.70);
  });
  it('awakening capstone mult +30% / +60%', () => {
    expect(awakenedSkillMult(2, 1, false, false)).toBeCloseTo(2);
    expect(awakenedSkillMult(2, 1, true, false)).toBeCloseTo(2.6);
    expect(awakenedSkillMult(2, 1, true, true)).toBeCloseTo(3.2);
  });
});

import { offlineHuntReward, OFFLINE_HUNT_CAP_HOURS } from './domain';
describe('r101 offline auto-hunt settlement', () => {
  const base = {
    level: 10, exp: 0, elapsedMs: 3600_000,
    heroAtk: 120, heroDef: 40, heroSpd: 80, heroHp: 400, heroMaxHp: 400,
    potions: 5, potionHealPct: 0.35,
    foe: { level: 11, hp: 370, atk: 47, def: 12, spd: 56, exp: 185, gold: 76 },
    recommendedLevel: 10,
  };
  it('settles kills/exp/gold for elapsed time, capped at 12h', () => {
    const oneHour = offlineHuntReward(base);
    expect(oneHour.kills).toBeGreaterThan(0);
    expect(oneHour.exp).toBeGreaterThan(0);
    expect(oneHour.gold).toBeGreaterThan(0);
    const capped = offlineHuntReward({ ...base, elapsedMs: 100 * 3600_000, potions: 999 });
    expect(capped.minutes).toBe(OFFLINE_HUNT_CAP_HOURS * 60);
    expect(capped.itemDrops).toBeLessThanOrEqual(10);
    expect(capped.potionDrops).toBeLessThanOrEqual(20);
  });
  it('under 5 minutes or low HP at exit: no hunt', () => {
    expect(offlineHuntReward({ ...base, elapsedMs: 4 * 60000 }).kills).toBe(0);
    const low = offlineHuntReward({ ...base, heroHp: 100 });
    expect(low.kills).toBe(0);
    expect(low.stoppedEarly).toBe(true);
  });
  it('survival limit: no potions vs hard-hitting foe stops early, potions extend', () => {
    const hard = { ...base, foe: { ...base.foe, atk: 300, hp: 2000 }, elapsedMs: 12 * 3600_000 };
    const noPotion = offlineHuntReward({ ...hard, potions: 0 });
    const withPotion = offlineHuntReward({ ...hard, potions: 50 });
    expect(noPotion.stoppedEarly).toBe(true);
    expect(withPotion.kills).toBeGreaterThan(noPotion.kills);
    expect(withPotion.potionsUsed).toBeGreaterThan(0);
    expect(withPotion.potionsUsed).toBeLessThanOrEqual(50);
  });
  it('level-gap penalty applies and levels gained are simulated', () => {
    const over = offlineHuntReward({ ...base, level: 40, heroAtk: 900, heroHp: 2000, heroMaxHp: 2000 });
    const proper = offlineHuntReward({ ...base, heroAtk: 900, heroHp: 2000, heroMaxHp: 2000 });
    expect(over.exp).toBeLessThan(proper.exp);
    const long = offlineHuntReward({ ...base, elapsedMs: 12 * 3600_000, potions: 999, heroAtk: 900, heroHp: 2000, heroMaxHp: 2000 });
    expect(long.levelAfter).toBeGreaterThan(base.level);
  });
});

import { ATTENDANCE_REWARDS, kstDateKey, nextKstResetMs,
  normalizeAttendance, attendanceNextDay, claimAttendance } from './domain';

describe('attendance 1A', () => {
  it('KST 00:00 boundary: 23:59:59 -> 00:00:00, no 05:00 reset', () => {
    // 2026-12-29 23:59:59 KST = 2026-12-29 14:59:59 UTC
    expect(kstDateKey(Date.UTC(2026, 11, 29, 14, 59, 59))).toBe('2026-12-29');
    expect(kstDateKey(Date.UTC(2026, 11, 29, 15, 0, 0))).toBe('2026-12-30');
    // 04:59:59 and 05:00:00 KST share the same attendance day.
    expect(kstDateKey(Date.UTC(2026, 11, 29, 19, 59, 59))).toBe('2026-12-30');
    expect(kstDateKey(Date.UTC(2026, 11, 29, 20, 0, 0))).toBe('2026-12-30');
    expect(nextKstResetMs(Date.UTC(2026, 11, 29, 15, 0, 0))).toBe(Date.UTC(2026, 11, 30, 15, 0, 0));
    expect(nextKstResetMs(Date.UTC(2026, 11, 29, 14, 59, 59))).toBe(Date.UTC(2026, 11, 29, 15, 0, 0));
  });
  it('month end, year end and leap day roll over at KST midnight', () => {
    expect(kstDateKey(Date.UTC(2026, 0, 31, 15, 0))).toBe('2026-02-01');
    expect(kstDateKey(Date.UTC(2026, 11, 31, 15, 0))).toBe('2027-01-01');
    expect(kstDateKey(Date.UTC(2028, 1, 28, 15, 0))).toBe('2028-02-29');
    expect(kstDateKey(Date.UTC(2028, 1, 29, 15, 0))).toBe('2028-03-01');
  });
  it('old save without attendance normalizes to day 0 cycle 1; corrupt values clamp', () => {
    expect(normalizeAttendance(undefined)).toEqual({ day: 0, lastClaimDate: '', cycle: 1 });
    expect(normalizeAttendance({ day: 99, lastClaimDate: 'bad', cycle: 0 }))
      .toEqual({ day: 7, lastClaimDate: '', cycle: 1 });
  });
  it('claims Day 1 reward once; same window and clock rollback are blocked', () => {
    const r = claimAttendance(normalizeAttendance(undefined), '2026-12-29')!;
    expect(r.day).toBe(1);
    expect(r.reward).toEqual({ gold: 500, essence: 20, consumableId: 'hpPotion', consumableQty: 3 });
    expect(claimAttendance(r.state, '2026-12-29')).toBeNull();
    expect(claimAttendance(r.state, '2026-12-28')).toBeNull();
    expect(attendanceNextDay(r.state, '2026-12-29')).toBe(0);
  });
  it('missed days keep cumulative progress (no reset)', () => {
    const s = { day: 1, lastClaimDate: '2026-12-29', cycle: 1 };
    const r = claimAttendance(s, '2027-01-02')!;
    expect(r.day).toBe(2);
    expect(r.state).toEqual({ day: 2, lastClaimDate: '2027-01-02', cycle: 1 });
  });
  it('Day 7 then next day restarts at Day 1 with cycle + 1', () => {
    const s = { day: 6, lastClaimDate: '2026-12-29', cycle: 1 };
    const d7 = claimAttendance(s, '2026-12-30')!;
    expect(d7.day).toBe(7);
    expect(d7.reward.gold).toBe(8000);
    expect(claimAttendance(d7.state, '2026-12-30')).toBeNull();
    const next = claimAttendance(d7.state, '2026-12-31')!;
    expect(next.day).toBe(1);
    expect(next.state.cycle).toBe(2);
  });
  it('reward table totals match spec section 2', () => {
    expect(ATTENDANCE_REWARDS).toHaveLength(7);
    expect(ATTENDANCE_REWARDS.reduce((a, r) => a + r.gold, 0)).toBe(17000);
    expect(ATTENDANCE_REWARDS.reduce((a, r) => a + r.essence, 0)).toBe(550);
  });
});

describe('attendance 1B auto-open record', () => {
  it('normalize preserves a valid lastAutoOpenDate and drops a broken one', () => {
    expect(normalizeAttendance({ day: 2, lastClaimDate: '2026-12-28', cycle: 1, lastAutoOpenDate: '2026-12-29' }).lastAutoOpenDate).toBe('2026-12-29');
    expect(normalizeAttendance({ day: 2, lastClaimDate: '', cycle: 1, lastAutoOpenDate: 'x' }).lastAutoOpenDate).toBeUndefined();
  });
  it('claim keeps the auto-open record', () => {
    const r = claimAttendance({ day: 0, lastClaimDate: '', cycle: 1, lastAutoOpenDate: '2026-12-29' }, '2026-12-29');
    expect(r?.state.lastAutoOpenDate).toBe('2026-12-29');
  });
});
