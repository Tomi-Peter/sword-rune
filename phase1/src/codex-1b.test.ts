import { describe, it, expect } from 'vitest';
import { REGIONS } from './data';
import {
  CODEX_PAGES, CODEX_REWARD, CODEX_REWARD_TOTAL, CODEX_CLAIM_ALL_KEY,
  codexReward, codexClaimableRegions, codexClaimedCount, codexAllClaimed,
  codexComplete, codexRegionClaimed, normalizeCodexClaimed, claimCodexReward,
  type CodexClaimSave,
} from './codex';

// Spec: docs/development-plan/monster-codex/MONSTER_CODEX_SPEC_20261229.md §3 완성 보상 표.
const SPEC_REWARDS: Record<string, { gold: number; essence: number }> = {
  meadow: { gold: 300, essence: 20 },
  forest: { gold: 1_500, essence: 50 },
  desert: { gold: 3_000, essence: 80 },
  snow: { gold: 5_000, essence: 100 },
  dungeon: { gold: 8_000, essence: 150 },
  canyon: { gold: 10_000, essence: 150 },
  ruins: { gold: 12_000, essence: 150 },
  plateau: { gold: 60_000, essence: 400 },
};

function fillRegion(counters: Record<string, number>, regionId: string): void {
  const page = CODEX_PAGES.find(p => p.regionId === regionId)!;
  for (const id of page.monsterIds) counters[`codex_${id}`] = 1;
}

function fillAll(counters: Record<string, number>): void {
  for (const page of CODEX_PAGES) fillRegion(counters, page.regionId);
}

function newSave(overrides: Partial<CodexClaimSave> = {}): CodexClaimSave {
  return { gold: 100, essence: 10, counters: {}, codexClaimed: {}, ...overrides };
}

describe('Stage 14 몬스터 도감 1B — 완성 보상 표', () => {
  it('matches the spec table for all 8 regions exactly', () => {
    for (const page of CODEX_PAGES) {
      expect(CODEX_REWARD[page.regionId], page.regionId).toEqual(SPEC_REWARDS[page.regionId]);
      expect(codexReward(page.regionId), page.regionId).toEqual(SPEC_REWARDS[page.regionId]);
    }
    expect(Object.keys(CODEX_REWARD)).toHaveLength(8);
    expect(codexReward('citadel')).toBeNull(); // 2차(Lv.100 초과) 보상은 이번 범위 아님
    expect(codexReward('nope')).toBeNull();
  });

  it('sums to total gold 99,800 · essence 1,100 (8 regions = 60/60, no extra payout)', () => {
    const sum = Object.values(SPEC_REWARDS).reduce((a, r) => ({ gold: a.gold + r.gold, essence: a.essence + r.essence }), { gold: 0, essence: 0 });
    expect(sum).toEqual({ gold: 99_800, essence: 1_100 });
    expect(CODEX_REWARD_TOTAL).toEqual({ gold: 99_800, essence: 1_100 });
    expect(CODEX_PAGES.reduce((n, p) => n + p.monsterIds.length, 0)).toBe(60);
  });

  it('reward region ids are exactly the first 8 REGIONS and every region name resolves', () => {
    expect(Object.keys(CODEX_REWARD)).toEqual(CODEX_PAGES.map(p => p.regionId));
    expect(Object.keys(CODEX_REWARD)).toEqual(REGIONS.slice(0, 8).map(r => r.id));
  });
});

describe('Stage 14 도감 1B — codexClaimed 레거시·손상 세이브 호환', () => {
  it('defaults missing/legacy codexClaimed to an empty map {}', () => {
    expect(normalizeCodexClaimed(undefined)).toEqual({});
    expect(normalizeCodexClaimed(null)).toEqual({});
    expect(normalizeCodexClaimed(0)).toEqual({});
    expect(normalizeCodexClaimed('meadow')).toEqual({});
    expect(normalizeCodexClaimed([])).toEqual({});
  });

  it('keeps only strict true flags and accepts the old string[] shape', () => {
    expect(normalizeCodexClaimed({ meadow: true, forest: 'true', desert: 1, snow: false })).toEqual({ meadow: true });
    expect(normalizeCodexClaimed(['meadow', 'forest', 3, '', null])).toEqual({ meadow: true, forest: true });
  });

  it('records the all (60/60) flag only when all 8 region flags are true', () => {
    expect(normalizeCodexClaimed({ meadow: true, [CODEX_CLAIM_ALL_KEY]: true })).toEqual({ meadow: true });
    const full: Record<string, boolean> = {};
    for (const page of CODEX_PAGES) full[page.regionId] = true;
    expect(normalizeCodexClaimed(full)).toEqual({ ...full, [CODEX_CLAIM_ALL_KEY]: true });
  });

  it('legacy save without codexClaimed is incomplete everywhere and has no claimable reward', () => {
    const legacy = { counters: {}, gold: 100, essence: 10 } as CodexClaimSave;
    expect(codexClaimableRegions(legacy)).toEqual([]);
    expect(codexClaimedCount(legacy.codexClaimed)).toBe(0);
    expect(codexAllClaimed(legacy)).toBe(false);
    expect(codexRegionClaimed(legacy.codexClaimed, 'meadow')).toBe(false);
    const res = claimCodexReward(legacy, 'meadow');
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('incomplete');
    expect(legacy.gold).toBe(100);
    expect(legacy.essence).toBe(10);
  });
});

describe('Stage 14 도감 1B — 수령 판정·지급·중복 방지', () => {
  it('rejects an incomplete region and changes nothing', () => {
    const save = newSave({ counters: { codex_slime: 1, codex_shroom: 1, codex_meadowFox: 1, codex_wolf: 1 } }); // 4/5
    expect(codexComplete(save.counters, 'meadow')).toBe(false);
    expect(codexClaimableRegions(save)).toEqual([]);
    const res = claimCodexReward(save, 'meadow');
    expect(res).toMatchObject({ ok: false, reason: 'incomplete', regionId: 'meadow', regionName: '새벽 초원', registered: 4, total: 5 });
    expect(res.reward).toEqual({ gold: 300, essence: 20 });
    expect(save.gold).toBe(100);
    expect(save.essence).toBe(10);
    expect(save.codexClaimed).toEqual({});
    expect(codexClaimedCount(save.codexClaimed)).toBe(0);
  });

  it('grants exactly the region reward once and flips the claim flag', () => {
    const counters: Record<string, number> = {};
    fillRegion(counters, 'meadow');
    const save = newSave({ counters });
    expect(codexComplete(save.counters, 'meadow')).toBe(true);
    expect(codexClaimableRegions(save)).toEqual(['meadow']);

    const res = claimCodexReward(save, 'meadow');
    expect(res).toMatchObject({
      ok: true, regionId: 'meadow', regionName: '새벽 초원',
      reward: { gold: 300, essence: 20 }, claimedCount: 1, allClaimed: false,
      text: '새벽 초원 도감 완성 보상! +300G / +20정수',
    });
    expect(save.gold).toBe(400);
    expect(save.essence).toBe(30);
    expect(save.codexClaimed).toEqual({ meadow: true });
    expect(CODEX_CLAIM_ALL_KEY in save.codexClaimed!).toBe(false);
    expect(codexClaimableRegions(save)).toEqual([]);
    expect(codexRegionClaimed(save.codexClaimed, 'meadow')).toBe(true);
  });

  it('blocks duplicate claims on the same save, after reload, and on a re-normalized save', () => {
    const counters: Record<string, number> = {};
    fillRegion(counters, 'desert');
    const save = newSave({ counters });
    expect(claimCodexReward(save, 'desert').ok).toBe(true);
    expect(save.gold).toBe(3_100);
    expect(save.essence).toBe(90);

    const again = claimCodexReward(save, 'desert');
    expect(again).toMatchObject({ ok: false, reason: 'already-claimed', regionId: 'desert' });
    expect(save.gold).toBe(3_100);
    expect(save.essence).toBe(90);

    // reload: JSON round-trip + migrate normalization
    const reloaded = JSON.parse(JSON.stringify(save)) as CodexClaimSave;
    reloaded.codexClaimed = normalizeCodexClaimed(reloaded.codexClaimed);
    const afterReload = claimCodexReward(reloaded, 'desert');
    expect(afterReload).toMatchObject({ ok: false, reason: 'already-claimed' });
    expect(reloaded.gold).toBe(3_100);
    expect(reloaded.essence).toBe(90);
    expect(reloaded.codexClaimed).toEqual({ desert: true });
  });

  it('rejects a forged claimed flag before checking completion (no double grant)', () => {
    const save = newSave({ counters: {}, codexClaimed: { meadow: true } });
    const res = claimCodexReward(save, 'meadow');
    expect(res).toMatchObject({ ok: false, reason: 'already-claimed' });
    expect(save.gold).toBe(100);
    expect(save.essence).toBe(10);
  });

  it('rejects unknown or out-of-scope regions without touching the save', () => {
    const save = newSave({ counters: {} });
    for (const id of ['citadel', 'trench', '__proto__', 'toString', '']) {
      const res = claimCodexReward(save, id);
      expect(res).toMatchObject({ ok: false, reason: 'unknown-region' });
    }
    expect(save.gold).toBe(100);
    expect(save.essence).toBe(10);
    expect(save.codexClaimed).toEqual({});
  });

  it('pays only the claimed region while others stay claimable', () => {
    const counters: Record<string, number> = {};
    fillAll(counters);
    const save = newSave({ counters });
    expect(codexClaimableRegions(save)).toEqual(CODEX_PAGES.map(p => p.regionId));

    const res = claimCodexReward(save, 'plateau');
    expect(res.ok).toBe(true);
    expect(res.text).toBe('별빛 고원 도감 완성 보상! +60,000G / +400정수');
    expect(save.gold).toBe(60_100);
    expect(save.essence).toBe(410);
    expect(codexClaimableRegions(save)).toEqual(['meadow', 'forest', 'desert', 'snow', 'dungeon', 'canyon', 'ruins']);
    expect(res.allClaimed).toBe(false);
    expect(codexAllClaimed(save)).toBe(false);
  });

  it('all 8 claims pay total 99,800 gold / 1,100 essence exactly and set the 60/60 flag once', () => {
    const counters: Record<string, number> = {};
    fillAll(counters);
    const save = newSave({ counters, gold: 0, essence: 0 });
    expect(codexClaimableRegions(save)).toHaveLength(8);

    let totalGold = 0, totalEssence = 0;
    for (const page of CODEX_PAGES) {
      const res = claimCodexReward(save, page.regionId);
      expect(res.ok, page.regionId).toBe(true);
      totalGold += res.reward!.gold;
      totalEssence += res.reward!.essence;
      // every step re-check: no double pay
      expect(claimCodexReward(save, page.regionId).ok).toBe(false);
    }
    expect(totalGold).toBe(99_800);
    expect(totalEssence).toBe(1_100);
    expect(save.gold).toBe(99_800);
    expect(save.essence).toBe(1_100);
    expect(codexClaimedCount(save.codexClaimed)).toBe(8);
    expect(save.codexClaimed).toEqual({
      meadow: true, forest: true, desert: true, snow: true,
      dungeon: true, canyon: true, ruins: true, plateau: true,
      [CODEX_CLAIM_ALL_KEY]: true,
    });
    expect(codexAllClaimed(save)).toBe(true);
    expect(codexClaimableRegions(save)).toEqual([]);

    // reload + re-normalize: all flags stay, no claimable reward remains
    const reloaded = JSON.parse(JSON.stringify(save)) as CodexClaimSave;
    reloaded.codexClaimed = normalizeCodexClaimed(reloaded.codexClaimed);
    expect(reloaded.codexClaimed).toEqual(save.codexClaimed);
    expect(codexClaimableRegions(reloaded)).toEqual([]);
    expect(claimCodexReward(reloaded, 'meadow')).toMatchObject({ ok: false, reason: 'already-claimed' });
    expect(reloaded.gold).toBe(99_800);
    expect(reloaded.essence).toBe(1_100);
  });
});
