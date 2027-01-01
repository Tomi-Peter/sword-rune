import { describe, it, expect } from 'vitest';
import { MONSTERS, REGIONS } from './data';
import {
  CODEX_PAGES, CODEX_MONSTER_IDS, codexPage, codexRegionOf, codexEntries, codexCounterKey,
  codexKills, codexRegistered, codexProgress, recordCodexKills, codexRegisterNotice, isCodexMonster,
} from './codex';

describe('Stage 13 몬스터 도감 1A — 8지역 60종 고정 allowlist', () => {
  it('8 pages follow REGIONS order for the Lv.100-or-below regions', () => {
    expect(CODEX_PAGES.map(p => p.regionId)).toEqual(['meadow', 'forest', 'desert', 'snow', 'dungeon', 'canyon', 'ruins', 'plateau']);
    expect(CODEX_PAGES.map(p => p.regionId)).toEqual(REGIONS.slice(0, 8).map(r => r.id));
    expect(REGIONS.slice(0, 8).every(r => r.recommendedLevel <= 70)).toBe(true);
  });

  it('page sizes are 5·6·7·7·8·8·9·10 = 60 unique monsters', () => {
    expect(CODEX_PAGES.map(p => p.monsterIds.length)).toEqual([5, 6, 7, 7, 8, 8, 9, 10]);
    const all = CODEX_PAGES.flatMap(p => p.monsterIds);
    expect(all).toHaveLength(60);
    expect(new Set(all).size).toBe(60);
    expect(CODEX_MONSTER_IDS.size).toBe(60);
  });

  it('every allowlist id exists in MONSTERS and belongs to its page region', () => {
    for (const page of CODEX_PAGES) {
      for (const id of page.monsterIds) {
        const def = MONSTERS[id];
        expect(def, id).toBeTruthy();
        expect(def.id).toBe(id);
        // 초원 3종(slime·shroom·wolf)은 regionId가 없다 — 'meadow'로 취급한다(스펙 §5).
        expect(def.regionId ?? 'meadow').toBe(page.regionId);
        expect(def.level).toBeLessThanOrEqual(100);
      }
    }
  });

  it('meadow page includes the 3 regionId-less monsters and the boss', () => {
    const ids = codexPage('meadow')!.monsterIds;
    expect(ids).toEqual(expect.arrayContaining(['slime', 'shroom', 'wolf']));
    expect(MONSTERS.slime.regionId).toBeUndefined();
    expect(MONSTERS.meadowFox.regionId).toBe('meadow');
    expect(codexEntries('meadow').find(e => e.id === 'boss')?.boss).toBe(true);
  });

  it('excludes Lv.100+ regions, summons, and endgame-only monsters', () => {
    for (const id of ['citadelHound', 'trenchCoral', 'forgeGolem', 'stormGiant', 'templeKnight', 'raidAstel', 'towerMirror',
      // summons (summonId / boss phase summon ids)
      'trenchJelly', 'forgeEmber', 'stormSpark', 'templeEye', 'citadelKnight', 'templeHound', 'templeStatue']) {
      expect(isCodexMonster(id), id).toBe(false);
      expect(codexRegionOf(id), id).toBeNull();
    }
  });

  it('each region holds exactly the allowlisted monsters (no page over/under-count)', () => {
    for (const page of CODEX_PAGES) {
      const inRegion = Object.values(MONSTERS)
        .filter(m => (m.regionId ?? 'meadow') === page.regionId)
        .map(m => m.id)
        .sort();
      expect([...page.monsterIds].sort(), page.regionId).toEqual(inRegion);
    }
  });
});

describe('Stage 13 도감 entries ordering and numbering', () => {
  it('sorts by level ascending, ties by data.ts definition order, numbered #01~', () => {
    const desert = codexEntries('desert');
    expect(desert.map(e => e.no)).toEqual(['#01', '#02', '#03', '#04', '#05', '#06', '#07']);
    expect(desert.map(e => e.id)).toEqual([
      'desertGoblin', 'desertShroom', // Lv.20 — goblin first in data.ts
      'desertSkeleton', 'desertWolf', 'desertJackal', // Lv.21 — definition order
      'desertPlant', // Lv.22
      'desertBoss', // Lv.23 boss
    ]);
    expect(desert[0].def.level).toBe(20);
    expect(desert.every((e, i) => i === 0 || desert[i - 1].def.level <= e.def.level)).toBe(true);
    expect(desert[6].boss).toBe(true);
    expect(codexEntries('unknown')).toEqual([]);
  });

  it('every page has exactly one boss card (the region bossId)', () => {
    for (const page of CODEX_PAGES) {
      const entries = codexEntries(page.regionId);
      const bosses = entries.filter(e => e.boss).map(e => e.id);
      expect(bosses, page.regionId).toEqual([REGIONS.find(r => r.id === page.regionId)!.bossId]);
    }
  });
});

describe('Stage 13 도감 counters (counters[\'codex_\'+id])', () => {
  it('empty/legacy save counters show 0 progress (no migration needed)', () => {
    expect(codexProgress({}, 'meadow')).toEqual({ registered: 0, total: 5 });
    expect(codexProgress(undefined, 'desert')).toEqual({ registered: 0, total: 7 });
    expect(codexKills({}, 'slime')).toBe(0);
    expect(codexRegistered({}, 'slime')).toBe(false);
    expect(codexCounterKey('slime')).toBe('codex_slime');
    // malformed values never count as registered
    expect(codexKills({ codex_slime: -3 }, 'slime')).toBe(0);
    expect(codexKills({ codex_slime: Number.NaN }, 'slime')).toBe(0);
  });

  it('first kill registers once and announces once; repeat kills stack silently', () => {
    const counters: Record<string, number> = {};
    expect(recordCodexKills(counters, ['slime'])).toEqual(['slime']);
    expect(counters.codex_slime).toBe(1);
    expect(codexRegisterNotice(counters, 'slime')?.text).toBe('도감 등재: 이끼 슬라임 (1/5)');

    // second kill: no new registration, counter increments
    expect(recordCodexKills(counters, ['slime'])).toEqual([]);
    expect(counters.codex_slime).toBe(2);
    expect(codexKills(counters, 'slime')).toBe(2);
  });

  it('multiple identical foes in one battle count every defeated monster', () => {
    const counters: Record<string, number> = {};
    expect(recordCodexKills(counters, ['desertJackal', 'desertJackal', 'desertJackal'])).toEqual(['desertJackal']);
    expect(counters.codex_desertJackal).toBe(3);
    expect(codexProgress(counters, 'desert')).toEqual({ registered: 1, total: 7 });
  });

  it('notice shows page progress after registration (e.g. 도감 등재: 모래 자칼 (2/7))', () => {
    const counters: Record<string, number> = { codex_desertGoblin: 4 };
    recordCodexKills(counters, ['desertJackal']);
    expect(codexRegisterNotice(counters, 'desertJackal')?.text).toBe('도감 등재: 모래 자칼 (2/7)');
    expect(codexProgress(counters, 'desert')).toEqual({ registered: 2, total: 7 });
  });

  it('ignores monsters outside the 60 allowlist (summons, Lv.100+) and leaves their keys untouched', () => {
    const counters: Record<string, number> = {};
    expect(recordCodexKills(counters, ['trenchJelly', 'raidAstel', 'towerMirror', 'citadelKnight', 'not-a-monster'])).toEqual([]);
    expect(counters).toEqual({});
    expect(codexRegisterNotice(counters, 'trenchJelly')).toBeNull();
    expect(codexRegisterNotice({ codex_slime: 1 }, 'citadelKnight')).toBeNull();
  });

  it('keeps unrelated kill counters intact and reaches page completion count', () => {
    const counters: Record<string, number> = { kills: 42, kills_meadow: 10, eliteKills: 2 };
    const newly = recordCodexKills(counters, ['slime', 'shroom', 'meadowFox', 'wolf', 'boss']);
    expect(newly).toEqual(['slime', 'shroom', 'meadowFox', 'wolf', 'boss']);
    expect(codexProgress(counters, 'meadow')).toEqual({ registered: 5, total: 5 });
    expect(counters.kills).toBe(42);
    expect(counters.kills_meadow).toBe(10);
    expect(counters.eliteKills).toBe(2);
  });

  it('every allowlisted monster maps back to exactly one page', () => {
    for (const page of CODEX_PAGES) {
      for (const id of page.monsterIds) expect(codexRegionOf(id)).toBe(page.regionId);
    }
  });
});
