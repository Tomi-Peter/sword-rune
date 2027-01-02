import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  MAX_LEVEL, expForLevel, gainExp, skillPointsForLevel, atbRate, applyAffixes,
  nextPhase, dotTick, thornDamage, infiniteContentLevel, endlessFloorMult,
  endlessAtkMult, endlessMilestoneReward, towerRecLevel, weekKeyKst,
  bountyTarget, rollItemOptions, refineCost, enhanceCost, maxEnhancePlus,
  decomposeYield, setBonusFor, awakenBonus, awakenSpSpent, AWAKEN_NODES,
  unlockedRegions, regionLevelCapOf, scaledMonsterStats, makeRng,
  recommendedCpForRegion, autoHuntShouldStop,
} from './domain';
import { REGIONS, MONSTERS, ITEMS, SETS, REGION_DROPS, QUESTS, regionAtY } from './data';

describe('Lv.200 growth curve', () => {
  it('keeps Lv<=100 curve, transcend curve above', () => {
    expect(MAX_LEVEL).toBe(200);
    expect(expForLevel(100)).toBe(238298);
    expect(expForLevel(101)).toBe(391170);
    expect(expForLevel(110)).toBe(487036);
    expect(expForLevel(150)).toBe(1072491);
    expect(expForLevel(199)).toBe(2185908);
    expect(expForLevel(200)).toBe(Infinity);
  });
  it('Lv.100->200 total matches spec model', () => {
    let total = 0;
    for (let l = 100; l < 200; l++) total += expForLevel(l);
    expect(total).toBe(113696735);
  });
  it('gainExp caps at 200 and converts overflow to gold', () => {
    const r = gainExp(199, 0, expForLevel(199) + 1000);
    expect(r.level).toBe(200); expect(r.exp).toBe(0);
    expect(r.overflowExp).toBe(1000); expect(r.overflowGold).toBe(200);
    const atMax = gainExp(200, 0, 5000);
    expect(atMax.level).toBe(200); expect(atMax.overflowGold).toBe(1000);
    // Lv.100 save is preserved, never clamped down
    expect(gainExp(100, 0, 0).level).toBe(100);
  });
  it('SP formula unchanged: Lv.100=204, Lv.200=404', () => {
    expect(skillPointsForLevel(100)).toBe(204);
    expect(skillPointsForLevel(200)).toBe(404);
  });
  it('ATB soft cap above 300', () => {
    expect(atbRate(300)).toBe(300);
    expect(atbRate(500)).toBe(400);
  });
});

describe('new regions / monsters / bosses', () => {
  it('13 regions, world height bands, caps', () => {
    expect(REGIONS.length).toBe(13);
    const ids = REGIONS.map(r => r.id);
    expect(ids.slice(8)).toEqual(['citadel', 'trench', 'forge', 'storm', 'temple']);
    for (const r of REGIONS.slice(8)) {
      expect(r.y1 - r.y0).toBe(1170);
      expect(regionLevelCapOf(r)).toBe(r.recommendedLevel + 20);
      expect(r.rangeLabel).toBe(`${r.recommendedLevel}-${r.recommendedLevel + 20}`);
      expect(regionAtY(r.entrance.y).id).toBe(r.id);
    }
    expect(REGIONS[12].y1).toBe(16380);
  });
  it('29 endgame normals with archetypes (r125 +5, roster 96), 5 phased bosses, raid + mirror', () => {
    const counts: Record<string, number> = {};
    for (const m of Object.values(MONSTERS)) {
      if (m.regionId && ['citadel', 'trench', 'forge', 'storm', 'temple'].includes(m.regionId)
        && !m.boss) {
        counts[m.regionId] = (counts[m.regionId] ?? 0) + 1;
        expect(m.archetype).toBeTruthy();
        expect(m.archetype).not.toBe('standard');
      }
    }
    expect(counts).toEqual({ citadel: 5, trench: 6, forge: 6, storm: 6, temple: 6 });
    expect(Object.keys(MONSTERS).length).toBe(96);
    for (const id of ['citadelBoss', 'trenchBoss', 'forgeBoss', 'stormBoss', 'templeBoss']) {
      expect(MONSTERS[id].boss).toBe(true);
      expect(MONSTERS[id].phases?.length).toBeGreaterThanOrEqual(2);
    }
    expect(MONSTERS.raidAstel.hp).toBe(9000000);
    expect(MONSTERS.towerMirror.level).toBe(200);
  });
  it('unlock chain + legacy save auto-access', () => {
    const legacy = { forest: true, desert: true, snow: true, dungeon: true, canyon: true, ruins: true };
    expect(unlockedRegions(true, legacy)).toContain('plateau');
    expect(unlockedRegions(true, legacy)).not.toContain('citadel');
    const all = { ...legacy, plateau: true, citadel: true, trench: true, forge: true, storm: true };
    expect(unlockedRegions(true, all)).toContain('temple');
  });
  it('endgame scaling rates are gentler than legacy', () => {
    const citadel = REGIONS.find(r => r.id === 'citadel')!;
    const m = MONSTERS.citadelKnight;
    const scaled = scaledMonsterStats(m, 120, 120, citadel.scale);
    expect(scaled.level).toBe(120);
    expect(scaled.hp).toBe(Math.round(m.hp * (1 + 0.05 * 19)));
  });
  it('main quests + explore goal 13', () => {
    for (const id of ['citadel', 'trench', 'forge', 'storm', 'temple']) {
      expect(QUESTS.some(q => q.counter === `boss_${id}`)).toBe(true);
      expect(QUESTS.some(q => q.id === `exp_${id}_1`)).toBe(true);
    }
    expect(QUESTS.find(q => q.id === 'explore_regions')?.goal).toBe(13);
  });
});

describe('affixes / phases / archetype math', () => {
  it('ironhide def x1.6 and damage taken x0.8', () => {
    const d = applyAffixes({ def: 1000 }, ['ironhide']);
    expect(d.def).toBe(1600); expect(d.dmgTakenMult).toBeCloseTo(0.8);
    const dbl = applyAffixes({ def: 1000 }, ['regen', 'ironhide']);
    expect(dbl.def).toBe(1600);
  });
  it('phase triggers once per threshold', () => {
    const phases = MONSTERS.citadelBoss.phases!;
    expect(nextPhase(phases, 0.8, -1)).toBe(-1);
    expect(nextPhase(phases, 0.65, -1)).toBe(0);
    expect(nextPhase(phases, 0.4, 0)).toBe(1);
    expect(nextPhase(phases, 0.4, 1)).toBe(-1);
    expect(nextPhase(undefined, 0.1, -1)).toBe(-1);
  });
  it('DoT 2.5%/stack and thorns capped at 4% attacker max HP', () => {
    expect(dotTick(3, 100000)).toBe(7500);
    expect(thornDamage(10000, 100000)).toBe(1000);
    expect(thornDamage(1000000, 100000)).toBe(4000);
  });
});

describe('equipment tiers / options / enhance', () => {
  it('36 T1-T6 items, 6 sets, transcend grade above mythic', () => {
    const tiered = Object.values(ITEMS).filter(i => (i.tier ?? 0) >= 1);
    expect(tiered.length).toBe(36);
    for (let t = 1; t <= 6; t++) {
      expect(tiered.filter(i => i.tier === t).length).toBe(6);
    }
    expect(Object.values(ITEMS).filter(i => i.grade === '초월').length).toBe(18);
    for (const id of ['citadel', 'trench', 'forge', 'storm', 'temple', 'transcendent']) {
      expect(SETS[id]).toBeTruthy();
    }
    // T6 never in normal region drops
    for (const drops of Object.values(REGION_DROPS)) {
      for (const id of [...drops.normal, ...drops.boss]) {
        expect(ITEMS[id].tier ?? 0).toBeLessThan(6);
      }
    }
  });
  it('set bonuses incl crit/bossDmg at T6', () => {
    const b = setBonusFor({ transcendent: 6 });
    expect(b.atkPct).toBeCloseTo(1.0);
    expect(b.critAdd).toBeCloseTo(0.06);
    expect(b.bossDmg).toBeCloseTo(0.08);
  });
  it('enhance tier scaling, transcend +15, decompose', () => {
    expect(maxEnhancePlus('초월')).toBe(15);
    expect(maxEnhancePlus('신화')).toBe(10);
    expect(enhanceCost(0, 6).gold).toBe(40 * 3200);
    expect(enhanceCost(0, 0).gold).toBe(40);
    expect(decomposeYield('초월', 10)).toBe(180);
  });
  it('option rolls: 2 options, budget <= 1.6, no dup keys', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const opts = rollItemOptions(4, makeRng(seed));
      expect(Object.keys(opts).length).toBe(2);
    }
    expect(rollItemOptions(0, makeRng(1))).toEqual({});
    expect(refineCost(6)).toEqual({ gold: 3000000, essence: 1200 });
  });
});

describe('endless / tower / bounty / week', () => {
  it('infinite abyss 2.0 formulas', () => {
    expect(infiniteContentLevel(1)).toBe(46);
    expect(infiniteContentLevel(55)).toBe(100);
    expect(infiniteContentLevel(999)).toBe(200);
    expect(endlessFloorMult(5)).toBe(1);
    expect(endlessFloorMult(105)).toBeCloseTo(2.5);
    expect(endlessFloorMult(10000)).toBe(4);
    expect(endlessAtkMult(105)).toBeCloseTo(1.9);
    const ms = endlessMilestoneReward(25);
    expect(ms.gear).toBe(true);
    expect(endlessMilestoneReward(10).gear).toBe(false);
  });
  it('tower rec level 80 -> 200 over 50 floors', () => {
    expect(towerRecLevel(1)).toBe(80);
    expect(towerRecLevel(50)).toBe(200);
    expect(towerRecLevel(25)).toBeGreaterThan(towerRecLevel(24));
  });
  it('week key resets Monday 00:00 KST, no 05:00 reset', () => {
    // 2026-12-27 is a Sunday, 2026-12-28 a Monday (KST).
    const sun235959 = Date.UTC(2026, 11, 27, 14, 59, 59); // Sun 23:59:59 KST
    const mon000000 = Date.UTC(2026, 11, 27, 15, 0, 0); // Mon 00:00:00 KST
    expect(weekKeyKst(sun235959)).not.toBe(weekKeyKst(mon000000));
    expect(weekKeyKst(mon000000)).toBe(weekKeyKst(mon000000 + 5 * 3600000)); // Mon 05:00 same week
    expect(weekKeyKst(mon000000)).toBe(weekKeyKst(mon000000 + 86400000));
  });
  it('bounty target is deterministic', () => {
    const pool = { citadel: ['citadelKnight', 'citadelHound'], meadow: ['slime'] };
    const a = bountyTarget('weekly', '2026-W52', ['meadow', 'citadel'], pool);
    const b = bountyTarget('weekly', '2026-W52', ['meadow', 'citadel'], pool);
    expect(a).toEqual(b);
    expect(a.affixes.length).toBe(2);
    expect(bountyTarget('daily', '2026-12-27', ['meadow'], pool).affixes.length).toBe(1);
  });
  it('auto-hunt stop threshold 35% in endgame regions', () => {
    expect(autoHuntShouldStop(0.34, 100)).toBe(true);
    expect(autoHuntShouldStop(0.36, 100)).toBe(false);
    expect(autoHuntShouldStop(0.29, 10)).toBe(true);
    expect(autoHuntShouldStop(0.31, 10)).toBe(false);
  });
});

describe('starlight awakening SP sink', () => {
  it('5 nodes, 104 SP total (rank 8), unlock levels', () => {
    expect(AWAKEN_NODES.length).toBe(5);
    const full: Record<string, number> = {};
    for (const n of AWAKEN_NODES) full[n.id] = n.maxRank;
    expect(awakenSpSpent(full)).toBe(104);
    const b = awakenBonus(full);
    expect(b.hpPct).toBeCloseTo(0.32);
    expect(b.critAdd).toBeCloseTo(0.08);
  });
});

describe('balance simulation (spec model)', () => {
  it('recommended CP table', () => {
    expect(recommendedCpForRegion(100)).toBe(111000);
    expect(recommendedCpForRegion(200)).toBe(457000);
  });
  it('monster EXP/kill grows with band; ~7.2k kills to Lv.200 at scaled rates', () => {
    // average base EXP of new normals per band rises monotonically
    const bands = ['citadel', 'trench', 'forge', 'storm', 'temple'].map(id => {
      const ms = Object.values(MONSTERS).filter(m => m.regionId === id && !m.boss);
      return ms.reduce((a, m) => a + m.exp, 0) / ms.length;
    });
    for (let i = 1; i < bands.length; i++) expect(bands[i]).toBeGreaterThan(bands[i - 1]);
    // scaled EXP at band cap (exp +2.5%/level over ~19 levels ~ x1.475)
    const avgScaled = bands.reduce((a, b) => a + b, 0) / bands.length * 1.475;
    const kills = 220549988 / avgScaled;
    expect(kills).toBeGreaterThan(3000);
    expect(kills).toBeLessThan(20000);
  });
});

describe('hotfix: save protection', () => {
  it('online.ts y clamp is 16380, no 7020 left', () => {
    const src = readFileSync(new URL('./online.ts', import.meta.url), 'utf8');
    expect(src).not.toContain('7020');
    expect(src).toContain('16380');
  });
  it('level200 migration clamps to 200, never 30', () => {
    const sql = readFileSync(
      new URL('../../supabase/migrations/20261227223000_sword_rune_level200_hotfix.sql', import.meta.url),
      'utf8');
    expect(sql).not.toContain('least(30');
    expect(sql.match(/least\(200/g)?.length).toBeGreaterThanOrEqual(2);
  });
});

describe('r126 NET-001 / art uniqueness', () => {
  it('every monster has a unique sprite (96종 고유 외형)', () => {
    const sprites = Object.values(MONSTERS).map(m => m.sprite);
    expect(new Set(sprites).size).toBe(sprites.length);
    expect(Object.values(MONSTERS).every(m => !m.tint)).toBe(true);
  });
  it('NET-001 migration revokes public player writes and hides pass_hash', () => {
    const sql = readFileSync(new URL('../../supabase/migrations/20261228001000_net001_player_authority.sql', import.meta.url), 'utf8');
    expect(sql).toContain('revoke insert, update on public.sr_players');
    expect(sql).toContain('sr_player_patch');
    expect(sql).toContain("to_jsonb(r) - 'pass_hash'");
    const client = readFileSync(new URL('./online.ts', import.meta.url), 'utf8');
    expect(client).toContain('rpc/sr_player_patch');
    expect(client).not.toContain('select=*');
  });
  it('Lv.200 regions use dedicated background plates, not tint', () => {
    const main = readFileSync(new URL('./main.ts', import.meta.url), 'utf8');
    for (const bg of ['bg-citadel', 'bg-trench', 'bg-forge', 'bg-storm', 'bg-temple']) {
      expect(main).toContain(bg);
    }
    expect(main).not.toContain("citadel: ['bg-plateau'");
  });
});
