// Domain layer: pure game rules, no Phaser / DOM dependency.

export interface Stats {
  level: number; hp: number; maxHp: number; mp: number; maxMp: number;
  atk: number; def: number; spd: number; critRate: number; critDmg: number;
}

export function heroStats(level: number, equipAtk = 0, equipDef = 0): Stats {
  const l = Math.max(1, level);
  return {
    level: l,
    maxHp: 120 + (l - 1) * 22, hp: 120 + (l - 1) * 22,
    maxMp: 40 + (l - 1) * 6, mp: 40 + (l - 1) * 6,
    atk: 18 + (l - 1) * 4 + equipAtk,
    def: 6 + (l - 1) * 2 + equipDef,
    spd: 62 + (l - 1) * 2,
    critRate: 0.15, critDmg: 1.8,
  };
}

export const MAX_LEVEL = 200;
export function expForLevel(level: number): number {
  const l = Math.max(1, Math.floor(level));
  if (l >= MAX_LEVEL) return Infinity;
  const base = 60 * Math.pow(l, 1.45);
  // PLAYTEST_BALANCE_20261228 §7.1: early game x5, Lv.101+ at 43-51% of
  // the old curve so 1->100 and 100->200 are no longer 1.6% / 98.4%.
  if (l <= 100) return Math.round(base * 5);
  const f = 8 + 9 * ((l - 100) / 100);
  return Math.round(base * f);
}

// GP-007/QA-041 experience balance: content far below the hero level pays
// sharply less EXP so repeating low-level dungeons cannot outpace new
// content. Gold/items are NOT reduced — low-level gear farming stays open.
// Gap = hero level - content level. 30+ gap floor is 1% (screenshot cut off;
// chosen as the minimum so EXP never reads as a hard zero).
export function expRateForLevelGap(heroLevel: number, contentLevel: number): number {
  const gap = Math.floor(heroLevel) - Math.floor(contentLevel);
  if (gap <= 3) return 1;
  if (gap <= 7) return 0.8;
  if (gap <= 12) return 0.5;
  if (gap <= 19) return 0.2;
  if (gap <= 29) return 0.05;
  return 0.01;
}
export function adjustedExp(baseExp: number, heroLevel: number, contentLevel: number): number {
  if (baseExp <= 0) return 0;
  return Math.max(1, Math.round(baseExp * expRateForLevelGap(heroLevel, contentLevel)));
}
// Abyss dungeon content level by floor/difficulty (floor 1..5, diff 0..3).
// Normal floor 5 = Lv.18 boss content; each difficulty tier adds 5 levels so
// higher tiers stay relevant longer. Endless floors keep rising past 5.
export function dungeonRecommendedLevel(floor: number, diff: number): number {
  return 39 + Math.max(1, Math.floor(floor)) + Math.max(0, Math.floor(diff)) * 8; // dungeon rec Lv.40, floor5 boss Lv.44
}

export interface LevelResult { level: number; exp: number; levelsGained: number; overflowExp: number; overflowGold: number; }
export function gainExp(level: number, exp: number, amount: number): LevelResult {
  let lv = Math.min(MAX_LEVEL, Math.max(1, Math.floor(level))), e = Math.max(0, exp + amount), gained = 0;
  while (lv < MAX_LEVEL && e >= expForLevel(lv)) { e -= expForLevel(lv); lv++; gained++; }
  const overflowExp = lv >= MAX_LEVEL ? e : 0;
  return { level: lv, exp: lv >= MAX_LEVEL ? 0 : e, levelsGained: gained,
    overflowExp, overflowGold: Math.floor(overflowExp * 0.2) };
}

// Seeded RNG (mulberry32) so battles are reproducible.
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface HitResult { damage: number; crit: boolean; blocked: boolean; }
export function calcDamage(
  atk: number, def: number, skillMult: number,
  critRate: number, critDmg: number, rng: () => number,
  blockRate = 0,
): HitResult {
  const variance = 0.9 + rng() * 0.2;
  let dmg = Math.max(1, (atk * skillMult - def * 0.6) * variance);
  const crit = rng() < critRate;
  if (crit) dmg *= critDmg;
  const blocked = rng() < blockRate;
  if (blocked) dmg *= 0.5; // blocked hits deal half and lose crit bonus in effect
  return { damage: Math.round(dmg), crit: crit && !blocked, blocked };
}

// ATB gauge: fills at spd per second, action at 100.
export function atbRate(spd: number): number { return spd <= 300 ? spd : 300 + (spd - 300) * 0.5; }
export function atbAdvance(gauge: number, spd: number, dtSec: number): number {
  return Math.min(100, gauge + atbRate(spd) * 0.55 * dtSec);
}
export function atbReady(gauge: number): boolean { return gauge >= 100; }

export function combatPower(s: Stats): number {
  return Math.round(s.atk * 12 + s.def * 9 + s.maxHp * 1.6 + s.spd * 3 + s.critRate * 400);
}

export interface Drop { gold: number; exp: number; itemId: string | null; }
export function rollDrop(baseGold: number, baseExp: number, rng: () => number, itemPool: string[]): Drop {
  const gold = Math.round(baseGold * (0.8 + rng() * 0.5));
  const itemId = itemPool.length && rng() < 0.45 ? itemPool[Math.floor(rng() * itemPool.length)] : null;
  return { gold, exp: baseExp, itemId };
}

// ---------- Phase 2: progression ----------
export interface ClassMult { hpMult: number; mpMult: number; atkMult: number; defMult: number; spdAdd: number; critAdd: number; }
export interface EquipBonus { atk: number; def: number; hp: number; }
export interface PassiveBonus { atkPct: number; hpPct: number; defPct: number; critAdd: number; spdAdd: number; }
export const NO_PASSIVE: PassiveBonus = { atkPct: 0, hpPct: 0, defPct: 0, critAdd: 0, spdAdd: 0 };

export interface BuildBonus { atkPct: number; hpPct: number; defPct: number; critAdd: number; spdAdd: number; }
export const NO_BUILD: BuildBonus = { atkPct: 0, hpPct: 0, defPct: 0, critAdd: 0, spdAdd: 0 };
export function specializationBonus(id: string | null): BuildBonus {
  if (id === 'assault') return { ...NO_BUILD, atkPct: 0.12 };
  if (id === 'guard') return { ...NO_BUILD, hpPct: 0.15, defPct: 0.12 };
  if (id === 'swift') return { ...NO_BUILD, critAdd: 0.06, spdAdd: 12 };
  return NO_BUILD;
}
export function classStats(level: number, cls: ClassMult, equip: EquipBonus, passive: PassiveBonus, advanced: boolean,
                           setBonus: { atkPct: number; hpPct: number; defPct: number; critAdd?: number; bossDmg?: number },
                           secondAdvanced = false, build: BuildBonus = NO_BUILD): Stats {
  const base = heroStats(level, 0, 0);
  const adv = (advanced ? 1.15 : 1) * (secondAdvanced ? 1.18 : 1);
  const capPct = (v: number) => Math.min(2.5, v);
  const maxHp = Math.round((base.maxHp * cls.hpMult + equip.hp) * (1 + capPct(passive.hpPct + setBonus.hpPct + build.hpPct)) * adv);
  const maxMp = Math.round(base.maxMp * cls.mpMult * adv);
  return {
    level: base.level, hp: maxHp, maxHp, mp: maxMp, maxMp,
    atk: Math.round((base.atk * cls.atkMult + equip.atk) * (1 + capPct(passive.atkPct + setBonus.atkPct + build.atkPct)) * adv),
    def: Math.round((base.def * cls.defMult + equip.def) * (1 + capPct(passive.defPct + setBonus.defPct + build.defPct)) * adv),
    spd: base.spd + cls.spdAdd + passive.spdAdd + build.spdAdd + (advanced ? 5 : 0) + (secondAdvanced ? 6 : 0),
    critRate: Math.min(0.75, base.critRate + cls.critAdd + passive.critAdd + build.critAdd + (setBonus.critAdd ?? 0) + (advanced ? 0.05 : 0) + (secondAdvanced ? 0.04 : 0)),
    critDmg: base.critDmg,
  };
}

// Skill points: 3 at level 1 (so the first build exists), +1 per level after.
export function skillPointsForLevel(level: number): number { return 4 + Math.max(1, level) * 2; }
export function skillMultAtLevel(baseMult: number, skillLevel: number): number {
  return baseMult * (1 + 0.18 * Math.max(0, skillLevel - 1));
}
// Awakening (각성, merged into advancement Lv.50/100 in r94): the advancement
// capstone skill awakens — +30% damage after 1st advancement, +60% after 2nd.
export function awakenedSkillMult(baseMult: number, skillLevel: number, advanced: boolean, secondAdvanced: boolean, awakenTier = 0): number {
  const tierMult = [0, 1.75, 1.9, 2.05, 2.2, 2.35][Math.max(0, Math.min(5, Math.floor(awakenTier)))] ?? 0;
  const awaken = tierMult || (secondAdvanced ? 1.6 : advanced ? 1.3 : 1);
  return skillMultAtLevel(baseMult, skillLevel) * awaken;
}

// Equipment instance math
export function enhancedStat(base: number, plus: number): number {
  return Math.round(base * (1 + 0.12 * plus));
}
// ③ 고원(T0) → 성채(T1) 강화비 완화: 기존 [1, 100, 220, 450, 900, 1700, 3200] 은
// T0→T1 골드 배수가 ×100 절벽이었다. T1=20 부터 T2~T6 를 매 단계 약 ×2.2 로
// 매끄럽게 증가시킨다(20 → 45 → 100 → 220 → 480 → 1050). T0(1)는 그대로며
// 정수 배율도 기존 값 유지. 저장된 강화 수치(+N)는 변경하지 않는다.
export const ENHANCE_TIER_MULT: Array<[number, number]> = [[1,1],[20,6],[45,10],[100,16],[220,26],[480,40],[1050,70]];
export function enhanceCost(plus: number, tier = 0): { gold: number; essence: number } {
  const [gm, em] = ENHANCE_TIER_MULT[Math.max(0, Math.min(6, Math.floor(tier)))];
  return { gold: (40 + plus * 35) * gm, essence: (2 + plus * 2) * em };
}
export function maxEnhancePlus(grade: string): number { return grade === '초월' ? 15 : 10; }
export function decomposeYield(grade: string, plus: number): number {
  const base = grade === '초월' ? 120 : grade === '신화' ? 60 : grade === '전설' ? 42 : grade === '영웅' ? 26 : grade === '희귀' ? 14 : 6;
  return base + plus * (grade === '초월' ? 6 : 3);
}
export function itemScore(atk: number, def: number, hp: number): number {
  return atk * 12 + def * 9 + hp * 1.6;
}
export function setBonusFor(counts: Record<string, number>): { atkPct: number; hpPct: number; defPct: number; critAdd: number; bossDmg: number } {
  let atkPct = 0, hpPct = 0, defPct = 0, critAdd = 0, bossDmg = 0;
  if ((counts.meadow ?? 0) >= 2) atkPct += 0.05;
  if ((counts.meadow ?? 0) >= 4) hpPct += 0.10;
  if ((counts.dawn ?? 0) >= 2) atkPct += 0.10;
  if ((counts.dawn ?? 0) >= 4) { hpPct += 0.18; defPct += 0.10; }
  const tiers: Array<[string, number, number, number]> = [
    ['forest', 0.12, 0.20, 0.12], ['desert', 0.16, 0.24, 0.15],
    ['snow', 0.20, 0.30, 0.20], ['abyss', 0.28, 0.40, 0.28], ['canyon', 0.36, 0.50, 0.36], ['ruins', 0.44, 0.60, 0.44], ['plateau', 0.52, 0.70, 0.52],
    ['citadel', 0.60, 0.80, 0.60], ['trench', 0.68, 0.90, 0.68], ['forge', 0.76, 1.00, 0.76],
    ['storm', 0.84, 1.10, 0.84], ['temple', 0.92, 1.20, 0.92], ['transcendent', 1.00, 1.30, 1.00],
  ];
  for (const [id, atk2, hp4, def4] of tiers) {
    if ((counts[id] ?? 0) >= 2) atkPct += atk2;
    if ((counts[id] ?? 0) >= 4) { hpPct += hp4; defPct += def4; }
  }
  if ((counts.storm ?? 0) >= 4) critAdd += 0.03;
  if ((counts.temple ?? 0) >= 4) critAdd += 0.05;
  if ((counts.transcendent ?? 0) >= 4) { critAdd += 0.06; bossDmg += 0.08; }
  return { atkPct, hpPct, defPct, critAdd, bossDmg };
}

// Companion stats scale with hero level and their own enhancement.
export function companionStats(level: number, hpMult: number, atkMult: number, defMult: number, spd: number, plus: number): Stats {
  const base = heroStats(level, 0, 0);
  const m = 1 + 0.15 * plus;
  const maxHp = Math.round(base.maxHp * hpMult * m);
  return {
    level: base.level, hp: maxHp, maxHp, mp: 30, maxMp: 30,
    atk: Math.round(base.atk * atkMult * m * (1 + Math.max(0, level - 80) * 0.004)), def: Math.round(base.def * defMult * m),
    spd, critRate: 0.1, critDmg: 1.7,
  };
}
export function companionEnhanceCost(plus: number): number { return Math.round((80 + plus * 70) * Math.pow(1.55, Math.max(0, plus))); }

// Idle / offline rewards: per-minute rates, lighthouse doubles, capped hours.
export interface IdleReward { minutes: number; gold: number; exp: number; essence: number; }
export function idleReward(level: number, elapsedMs: number, lighthouseLit: boolean, capHours = 36, clearedRegions = 0,
                           contentLevel = level, foeGold?: number, foeExp?: number): IdleReward {
  const cappedMs = Math.min(Math.max(0, elapsedMs), capHours * 3600 * 1000);
  const minutes = Math.floor(cappedMs / 60000);
  const mult = (lighthouseLit ? 2 : 1) * (1 + Math.max(0, clearedRegions) * 0.25);
  const content = Math.max(1, Math.floor(contentLevel));
  // §4.5: idle (auto-hunt OFF) pays ~25% of offline auto-hunt instead of
  // 0.13%. When the caller supplies the region's average foe rewards the
  // curve is unified with offlineHuntReward (same foe, ~0.35 kills/min
  // equivalent); the fallback approximates that foe curve by content level.
  const approxFoeGold = foeGold ?? Math.round(14 * Math.exp(0.047 * Math.max(0, content - 1)) * (content >= 100 ? 6 : content >= 70 ? 2.4 : 1.6));
  const approxFoeExp = foeExp ?? Math.round(95 * Math.exp(0.038 * Math.max(0, content - 1)) * (content >= 100 ? 2.2 : 1.4));
  const rawExp = Math.floor(minutes * approxFoeExp * 0.35 * (lighthouseLit ? 1.25 : 1));
  return {
    minutes,
    gold: Math.floor(minutes * approxFoeGold * 0.35 * (lighthouseLit ? 1.25 : 1)),
    exp: rawExp > 0 ? adjustedExp(rawExp, level, content) : 0,
    essence: Math.floor(minutes * (0.4 + content / 25) * (lighthouseLit ? 1.25 : 1)),
  };
}


// ---------- Phase 3: regions / quests / dungeon ----------
export const REGION_ORDER = ['meadow', 'forest', 'desert', 'snow', 'dungeon', 'canyon', 'ruins', 'plateau', 'citadel', 'trench', 'forge', 'storm', 'temple'] as const;
export function unlockedRegions(lighthouseLit: boolean, clearedBosses: Record<string, boolean>): string[] {
  const out = ['meadow'];
  if (!lighthouseLit) return out;
  out.push('forest');
  if (!clearedBosses.forest) return out;
  out.push('desert');
  if (!clearedBosses.desert) return out;
  out.push('snow');
  if (!clearedBosses.snow) return out;
  out.push('dungeon');
  if (!clearedBosses.dungeon) return out;
  out.push('canyon');
  if (!clearedBosses.canyon) return out;
  out.push('ruins');
  if (!clearedBosses.ruins) return out;
  out.push('plateau');
  if (!clearedBosses.plateau) return out;
  out.push('citadel');
  if (!clearedBosses.citadel) return out;
  out.push('trench');
  if (!clearedBosses.trench) return out;
  out.push('forge');
  if (!clearedBosses.forge) return out;
  out.push('storm');
  if (!clearedBosses.storm) return out;
  out.push('temple');
  return out;
}
export function questReady(progress: number, goal: number, claimed: boolean): boolean {
  return !claimed && progress >= goal;
}
// Common KST reset clock (Tomi confirmed 2026-12-30): attendance, daily
// quests, daily bounty/challenge reset every day at 00:00 KST; weekly
// content resets Monday 00:00 KST. All reset keys derive from these
// helpers only, so the device timezone never moves a reset boundary.
const KST_OFFSET_MS = 9 * 3600 * 1000;
export function kstDateKey(nowMs: number): string {
  const kst = new Date(nowMs + KST_OFFSET_MS);
  const y = kst.getUTCFullYear(), m = String(kst.getUTCMonth() + 1).padStart(2, '0'), d = String(kst.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
export function nextKstResetMs(nowMs: number): number {
  const kst = new Date(nowMs + KST_OFFSET_MS);
  const nextKstMidnight = Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate() + 1);
  return nextKstMidnight - KST_OFFSET_MS;
}
export function dailyKey(date = new Date()): string {
  return kstDateKey(date.getTime());
}
export function isNewDaily(savedKey: string, date = new Date()): boolean {
  return savedKey !== dailyKey(date);
}
export function eliteStats<T extends { hp: number; atk: number; def: number; exp: number; gold: number }>(base: T): T {
  return { ...base, hp: Math.round(base.hp * 1.8), atk: Math.round(base.atk * 1.25),
    def: Math.round(base.def * 1.3), exp: Math.round(base.exp * 2), gold: Math.round(base.gold * 2) };
}
export function dungeonReward(clears: number): { gold: number; exp: number; essence: number } {
  // GP-007: first-clear bonus is separate; repeat clears pay a fixed lower
  // reward. Cumulative clears never raise EXP/gold without bound.
  return clears <= 0
    ? { gold: 900, exp: 1100, essence: 45 }
    : { gold: 600, exp: 700, essence: 30 };
}
export function buildPresetOrder(preset: string, skillIds: string[]): string[] {
  // skillIds are class actives in data order: [aoe-ish, single, sustain, advanced] for every class
  const order = preset === 'single' ? [1, 3, 0, 2] : preset === 'survival' ? [2, 0, 1, 3] : [0, 3, 1, 2];
  const rest = skillIds.map((_, i) => i).filter(i => !order.includes(i));
  return [...order, ...rest].map(i => skillIds[i]).filter(Boolean);
}

// ---------- Phase 6.9 gameplay polish ----------
// GP-012 abyss dungeon: 5 floors, difficulty tiers, endless separate.
export const DUNGEON_FLOOR_COUNT = 5;
export function dungeonDifficultyMult(diff: number): number { return 1 + Math.max(0, diff) * 0.45; }
export function dungeonFloorReward(floor: number, diff: number, heroLevel?: number): { gold: number; exp: number; essence: number } {
  const f = Math.max(1, floor), m = dungeonDifficultyMult(diff);
  const rawExp = Math.round((140 + Math.min(f, DUNGEON_FLOOR_COUNT) * 70) * m);
  return { gold: Math.round((120 + Math.min(f, DUNGEON_FLOOR_COUNT) * 60) * m),
    exp: heroLevel == null ? rawExp : adjustedExp(rawExp, heroLevel, dungeonRecommendedLevel(f, diff)),
    essence: Math.round((6 + Math.min(f, DUNGEON_FLOOR_COUNT) * 3) * m) };
}
export function dungeonFinalReward(diff: number, clears: number, heroLevel?: number): { gold: number; exp: number; essence: number } {
  const base = dungeonReward(clears), m = dungeonDifficultyMult(diff);
  const rawExp = Math.round(base.exp * m);
  return { gold: Math.round(base.gold * m),
    exp: heroLevel == null ? rawExp : adjustedExp(rawExp, heroLevel, dungeonRecommendedLevel(DUNGEON_FLOOR_COUNT, diff)),
    essence: Math.round(base.essence * m) };
}
export function endlessFloorMult(floor: number): number { return Math.min(4.0, 1 + 0.015 * Math.max(0, Math.floor(floor) - 5)); }
// GP-002 manual focus: attacking the player-selected target deals bonus.
export const FOCUS_BONUS = 1.15;
// GP-003 auto hunt safety stop.
export function autoHuntShouldStop(hpRatio: number, recommendedLevel = 0): boolean { return hpRatio < (recommendedLevel >= 100 ? 0.35 : 0.3); }
// GP-010 balance helper: estimated seconds to kill.
export function estimateTtk(atk: number, def: number, foeHp: number, spd: number): number {
  const perHit = Math.max(1, atk - def * 0.6);
  const hits = Math.ceil(foeHp / perHit);
  const interval = 100 / Math.max(1, spd * 0.55);
  return Math.round(hits * interval * 10) / 10;
}
// GP-006 preset preview: points that would be spent given available points.
export function presetSpendPreview(available: number, slots: number): number {
  return Math.max(0, Math.min(available, slots));
}

// Region entry gate: recommended level is a hard entry requirement
// (Lv.19 cannot enter a Lv.40 region). Already-inside legacy saves are
// not kicked out; only new entry/travel is blocked.
export function regionEntryAllowed(level: number, recommendedLevel: number): boolean {
  return level >= recommendedLevel;
}

// GP-007 companion unlock gates: recruited companions stay (legacy saves), others need level.
export function companionUnlocked(level: number, unlockLevel: number, recruited: boolean): boolean {
  return recruited || level >= unlockLevel;
}

// Progressive list reveal: future entries stay hidden until unlocked one by
// one; only the next locked entry may show as a teaser (regions/companions).
export function questVisible(unlockLevel: number, level: number, claimed: boolean,
                             progress: number, regionUnlocked: boolean): boolean {
  return claimed || progress > 0 || (level >= unlockLevel && regionUnlocked);
}
export function visibleWithNextLocked<T>(items: T[], isUnlocked: (item: T) => boolean): T[] {
  const out: T[] = []; let teaserShown = false;
  for (const item of items) {
    if (isUnlocked(item)) out.push(item);
    else if (!teaserShown) { out.push(item); teaserShown = true; }
  }
  return out;
}

// ---------- potions / revive (ROADMAP 2.6, GP-007/GP-002) ----------
export function potionRestore(max: number, pct: number): number {
  return Math.max(0, Math.round(max * pct));
}
export function potionUsable(count: number, cooldownUntil: number, now: number,
                             current: number, max: number): boolean {
  return count > 0 && now >= cooldownUntil && current < max;
}
// Drop table: normal kills sometimes drop a basic potion, bosses always
// drop the best unlocked tier. Returns consumable id or null.
export function rollPotionDrop(rng: () => number, boss: boolean, level: number): string | null {
  if (boss) return level >= 20 ? 'hpPotionL' : 'hpPotion';
  const r = rng();
  if (r < 0.06) return 'hpPotion';
  if (r < 0.10 && level >= 5) return 'mpPotion';
  return null;
}
export function autoPotionShouldUse(autoHunt: boolean, hpRatio: number, count: number,
                                    cooldownUntil: number, now: number): boolean {
  return autoHunt && hpRatio < 0.35 && count > 0 && now >= cooldownUntil;
}
// Revive policy: defeat revives at full HP/MP (gold loss kept elsewhere).
export function reviveStats(maxHp: number, maxMp: number): { hp: number; mp: number } {
  return { hp: maxHp, mp: maxMp };
}
// Death penalty (§4.5): 3% of held gold with a level-scaled cap, instead
// of an uncapped 10% that made late-game deaths the largest gold sink.
export function deathGoldLoss(gold: number, level: number): number {
  const cap = 250000 + Math.max(1, Math.floor(level)) * 2500;
  return Math.max(0, Math.min(Math.floor(Math.max(0, gold) * 0.03), cap));
}
// Potential (max-enhance) score: new-tier +0 vs old-tier +10 paradox fix.
export function potentialScore(atk: number, def: number, hp: number, plus: number, grade: string): number {
  const maxPlus = maxEnhancePlus(grade);
  const ratio = (1 + 0.12 * maxPlus) / (1 + 0.12 * Math.max(0, plus));
  return itemScore(atk * ratio, def * ratio, hp * ratio);
}
// Mid-band milestones (§8 P1): Lv.90 + every X10 in 100-200 bands.
export const MILESTONE_LEVELS = [90, 110, 130, 150, 170, 190] as const;
export function milestoneReward(level: number): { exp: number; gold: number; essence: number } {
  const l = Math.max(1, Math.floor(level));
  return { exp: Math.round(expForLevel(Math.min(199, l)) * 1.5),
    gold: Math.round(20000 * Math.pow(1.045, l)), essence: 250 + l * 4 };
}
// Boss readiness for auto-hunt: if the party cannot realistically kill the
// boss yet, auto-hunt farms nearby monsters to grow instead of wiping.
export function bossReady(heroLevel: number, heroAtk: number, heroSpd: number, heroMaxHp: number,
                          boss: { level: number; hp: number; atk: number; def: number;
                            phases?: BossPhaseLike[]; summonHpTotal?: number }): boolean {
  if (heroLevel < boss.level - 2) return false;
  // §7.2: phases count. Effective HP includes summons, shields and
  // damage-taken reduction; effective ATK includes phase multipliers and
  // the big-attack spike, with a stricter 28% max-HP threshold.
  let effHp = boss.hp + Math.max(0, boss.summonHpTotal ?? 0);
  let effAtk = Math.max(1, boss.atk);
  for (const ph of boss.phases ?? []) {
    if (ph.shieldPct) effHp += boss.hp * ph.shieldPct;
    if (ph.dmgTakenMult && ph.dmgTakenMult < 1) effHp /= ph.dmgTakenMult;
    if (ph.atkMult) effAtk = Math.max(effAtk, boss.atk * ph.atkMult);
    if (ph.aoeBig) effAtk = Math.max(effAtk, boss.atk * (ph.atkMult ?? 1) * 1.35);
  }
  if (estimateTtk(heroAtk, boss.def, effHp, heroSpd) > 75) return false;
  if (effAtk > heroMaxHp * 0.28) return false;
  return true;
}

// ---------- monster level scaling (r95) ----------
// Mobs grow with the hero level, capped at the region's level-range end
// (meadow 1-10 cap 10, forest 10-20 cap 20, ..., ruins 60-70 cap 70).
// A mob never scales below its base level. Per scaled level: HP +16%,
// ATK +10%, DEF +8%, EXP/gold +12% (linear on base). Bosses scale at
// half rate so a late boss attempt stays fair. EXP level-gap correction
// uses the scaled level, so in-range farming keeps paying while a hero
// far above the cap still falls off via expRateForLevelGap.
export function regionLevelCap(recommendedLevel: number): number {
  return recommendedLevel <= 1 ? 10 : Math.floor(recommendedLevel) + 10;
}
export function scaledMonsterLevel(baseLevel: number, heroLevel: number, capLevel: number): number {
  return Math.max(Math.floor(baseLevel),
    Math.min(Math.floor(heroLevel), Math.max(Math.floor(baseLevel), Math.floor(capLevel))));
}
export interface ScalableMonster {
  level: number; hp: number; atk: number; def: number; exp: number; gold: number; boss?: boolean;
}
export interface ScaleRates { hp: number; atk: number; def: number; exp: number; gold: number; }
export const LEGACY_RATES: ScaleRates = { hp: 0.16, atk: 0.10, def: 0.08, exp: 0.12, gold: 0.12 };
export const ENDGAME_RATES: ScaleRates = { hp: 0.05, atk: 0.035, def: 0.04, exp: 0.05, gold: 0.025 };
export function regionLevelCapOf(region: { recommendedLevel: number; levelCap?: number }): number {
  return region.levelCap ?? regionLevelCap(region.recommendedLevel);
}
export function scaledMonsterStats<T extends ScalableMonster>(base: T, heroLevel: number, capLevel: number, rates: ScaleRates = LEGACY_RATES): T {
  const level = scaledMonsterLevel(base.level, heroLevel, capLevel);
  const d = (level - base.level) * (base.boss ? 0.5 : 1);
  if (d <= 0) return base;
  return { ...base, level,
    hp: Math.round(base.hp * (1 + rates.hp * d)),
    atk: Math.round(base.atk * (1 + rates.atk * d)),
    def: Math.round(base.def * (1 + rates.def * d)),
    exp: Math.round(base.exp * (1 + rates.exp * d)),
    gold: Math.round(base.gold * (1 + rates.gold * d)) };
}

// ---------- offline auto-hunt (r101, ROADMAP 2.8) ----------
// Leaving the game with auto-hunt ON keeps hunting: on return the elapsed
// time is settled as simulated field hunting in the region the hero stood
// in. Efficiency is 60% of online auto-hunt, capped at 12 hours, minimum
// 5 minutes. Kill speed comes from the same TTK estimate as online play;
// EXP takes the level-gap penalty (recomputed as levels are gained during
// the simulation) and mobs use the scaled stats, so offline hunting can
// never outpace actually playing the current content. Survival: expected
// incoming damage is paid from the HP pool above the 30% safety stop plus
// owned HP potions — without potions the hunt stops early instead of
// wiping. Below 30% HP at exit no offline hunt happens (idle reward path).
export const OFFLINE_HUNT_CAP_HOURS = 12;
export const OFFLINE_HUNT_EFFICIENCY = 0.6;
export interface OfflineHuntInput {
  level: number; exp: number; elapsedMs: number;
  heroAtk: number; heroDef: number; heroSpd: number;
  heroHp: number; heroMaxHp: number;
  potions: number; potionHealPct: number;
  foe: { level: number; hp: number; atk: number; def: number; spd: number; exp: number; gold: number };
  recommendedLevel: number;
  goldAvailable?: number; potionPrice?: number;
}
export interface OfflineHuntReward {
  minutes: number; huntedMinutes: number; kills: number; eliteKills: number;
  exp: number; gold: number; essence: number;
  itemDrops: number; potionDrops: number; potionsUsed: number;
  stoppedEarly: boolean; levelAfter: number; expAfter: number;
  potionsBought?: number; goldSpentOnPotions?: number; overflowGold?: number;
}
export function offlineKillsPerMinute(ttk: number, recommendedLevel = 0): number {
  return recommendedLevel >= 100
    ? Math.min(12, Math.max(0.3, (60 / (ttk + 1.5)) * OFFLINE_HUNT_EFFICIENCY))
    : Math.min(3, Math.max(0.3, (60 / (ttk + 10)) * OFFLINE_HUNT_EFFICIENCY));
}
export function offlineHuntReward(inp: OfflineHuntInput): OfflineHuntReward {
  const cappedMs = Math.min(Math.max(0, inp.elapsedMs), OFFLINE_HUNT_CAP_HOURS * 3600 * 1000);
  const minutes = Math.floor(cappedMs / 60000);
  const zero: OfflineHuntReward = { minutes, huntedMinutes: 0, kills: 0, eliteKills: 0,
    exp: 0, gold: 0, essence: 0, itemDrops: 0, potionDrops: 0, potionsUsed: 0,
    stoppedEarly: false, levelAfter: inp.level, expAfter: inp.exp, potionsBought: 0, goldSpentOnPotions: 0, overflowGold: 0 };
  if (minutes < 5) return zero;
  if (inp.heroMaxHp <= 0 || autoHuntShouldStop(inp.heroHp / inp.heroMaxHp, inp.recommendedLevel)) return { ...zero, stoppedEarly: true };
  const ttk = estimateTtk(inp.heroAtk, inp.foe.def, inp.foe.hp, inp.heroSpd);
  const killsPerMinute = offlineKillsPerMinute(ttk, inp.recommendedLevel);
  const plannedKills = Math.floor(minutes * killsPerMinute);
  // Expected damage taken per kill (companions/skills mitigate half).
  const foeHits = ttk * (inp.foe.spd * 0.55) / 100;
  const dmgPerKill = Math.max(0, inp.foe.atk - inp.heroDef * 0.6) * foeHits * 0.5;
  const hpPool = Math.max(0, inp.heroHp - inp.heroMaxHp * (inp.recommendedLevel >= 100 ? 0.35 : 0.3));
  const healPerPotion = Math.max(1, inp.heroMaxHp * inp.potionHealPct);
  // §7.5: potion shortage is auto-covered with gold (price is <0.5% of
  // the reward) instead of ending the hunt early.
  const potionPrice = Math.max(1, inp.potionPrice ?? 220);
  const affordable = Math.floor(Math.max(0, inp.goldAvailable ?? 0) / potionPrice);
  const effectivePotions = Math.max(0, inp.potions) + affordable;
  const survivalPool = hpPool + effectivePotions * healPerPotion;
  const killsBySurvival = dmgPerKill > 0 ? Math.floor(survivalPool / dmgPerKill) : plannedKills;
  const kills = Math.max(0, Math.min(plannedKills, killsBySurvival));
  if (kills <= 0) return { ...zero, stoppedEarly: true };
  const healNeeded = Math.max(0, kills * dmgPerKill - hpPool);
  const potionsUsedTotal = Math.min(effectivePotions, Math.ceil(healNeeded / healPerPotion));
  const potionsUsed = Math.min(Math.max(0, inp.potions), potionsUsedTotal);
  const potionsBought = Math.max(0, potionsUsedTotal - potionsUsed);
  // EXP simulated in chunks so the level-gap penalty tightens as the hero
  // levels up during the offline hunt.
  let level = inp.level, exp = inp.exp, totalExp = 0, overflowGold = 0, remaining = kills;
  while (remaining > 0) {
    const chunk = Math.min(10, remaining);
    const gained = adjustedExp(inp.foe.exp * chunk, level, inp.foe.level);
    totalExp += gained;
    const lv = gainExp(level, exp, gained);
    level = lv.level; exp = lv.exp; overflowGold += lv.overflowGold; remaining -= chunk;
  }
  return {
    minutes,
    huntedMinutes: Math.floor(kills / killsPerMinute),
    kills,
    eliteKills: Math.floor(kills * 0.05),
    exp: totalExp,
    gold: Math.floor(kills * inp.foe.gold * 0.95 * expRateForLevelGap(inp.level, inp.foe.level)) + overflowGold,
    essence: Math.floor(kills * (2 + Math.floor(inp.recommendedLevel / 3)) / 4),
    itemDrops: Math.min(10, Math.floor(kills * 0.15)),
    potionDrops: Math.min(20, Math.floor(kills * 0.09)),
    potionsUsed,
    stoppedEarly: kills < plannedKills,
    levelAfter: level,
    expAfter: exp,
    potionsBought,
    goldSpentOnPotions: potionsBought * potionPrice,
    overflowGold,
  };
}

// ---------- skill tree (r110 B hybrid 9-node) ----------
// User decision 2026-12-27: B hybrid, 9 nodes per class, tree that starts
// at the bottom root, branches apart and merges again on the way up
// (reference image structure only — no other game's design copied).
//   tier4:                active[3] capstone (needs advancement)
//   tier3:        passive[3]        passive[4]
//   tier2:   passive[0]  passive[2]  passive[1]
//   tier1:        active[0]        active[2]
//   tier0:                active[1] root
// Prereqs gate first learning only (callers), so existing saves that
// already learned a node keep levelling it. New passive[2..4] start
// unlearned; save skillLevels/SP/presets stay compatible.
export type SkillNodeKind = 'active' | 'passive';
// r116 SKILL_TREE_CHIIKAWA_SPEC_20261227: diamond/bottleneck DAG,
// 25 nodes/class in 12 rows (bottom->top 1-2-3-1-3-2-3-1-3-2-3-1).
// Row pitch 88px, column pitch 71px, tile 50px (spec section 2).
// Edges are the single source of truth: a node's prereqs are ALL
// connected lower nodes (first learning only, so existing saves keep
// levelling learned nodes). Capstone additionally needs advancement.
export interface SkillTreeCell { row: number; col: number }
const SKILL_TREE_CELLS: Record<string, SkillTreeCell> = {
  'active-1': { row: 0, col: 0 },
  'active-0': { row: 1, col: -0.5 }, 'active-2': { row: 1, col: 0.5 },
  'passive-0': { row: 2, col: -1 }, 'passive-2': { row: 2, col: 0 }, 'passive-1': { row: 2, col: 1 },
  'passive-5': { row: 3, col: 0 },
  'passive-3': { row: 4, col: -1 }, 'passive-7': { row: 4, col: 0 }, 'passive-4': { row: 4, col: 1 },
  'passive-6': { row: 5, col: -0.5 }, 'passive-8': { row: 5, col: 0.5 },
  'passive-9': { row: 6, col: -1 }, 'active-4': { row: 6, col: 0 }, 'passive-10': { row: 6, col: 1 },
  'active-5': { row: 7, col: 0 },
  'passive-11': { row: 8, col: -1 }, 'passive-13': { row: 8, col: 0 }, 'passive-12': { row: 8, col: 1 },
  'active-6': { row: 9, col: -0.5 }, 'passive-14': { row: 9, col: 0.5 },
  'passive-15': { row: 10, col: -1 }, 'active-7': { row: 10, col: 0 }, 'passive-16': { row: 10, col: 1 },
  'active-3': { row: 11, col: 0 },
};
const SKILL_TREE_EDGES: Record<string, Array<[SkillNodeKind, number]>> = {
  'active-0': [['active', 1]], 'active-2': [['active', 1]],
  'passive-0': [['active', 0]], 'passive-2': [['active', 0], ['active', 2]],
  'passive-1': [['active', 2]],
  'passive-5': [['passive', 0], ['passive', 2], ['passive', 1]],
  'passive-3': [['passive', 5]], 'passive-7': [['passive', 5]], 'passive-4': [['passive', 5]],
  'passive-6': [['passive', 3], ['passive', 7]], 'passive-8': [['passive', 7], ['passive', 4]],
  'passive-9': [['passive', 6]], 'active-4': [['passive', 6], ['passive', 8]],
  'passive-10': [['passive', 8]],
  'active-5': [['passive', 9], ['active', 4], ['passive', 10]],
  'passive-11': [['active', 5]], 'passive-13': [['active', 5]], 'passive-12': [['active', 5]],
  'active-6': [['passive', 11], ['passive', 13]],
  'passive-14': [['passive', 13], ['passive', 12]],
  'passive-15': [['active', 6]], 'active-7': [['active', 6], ['passive', 14]],
  'passive-16': [['passive', 14]],
  'active-3': [['passive', 15], ['active', 7], ['passive', 16]],
};
export function skillTreeCell(kind: SkillNodeKind, index: number): SkillTreeCell {
  return SKILL_TREE_CELLS[`${kind}-${index}`] ?? { row: 0, col: 0 };
}
export function skillTreeBranch(kind: SkillNodeKind, index: number): number {
  const col = skillTreeCell(kind, index).col;
  return col < 0 ? 0 : col > 0 ? 2 : 1;
}
export function skillTreeTier(kind: SkillNodeKind, index: number): number {
  return skillTreeCell(kind, index).row;
}
export function skillTreePrereqs(kind: SkillNodeKind, index: number):
  Array<{ kind: SkillNodeKind; index: number }> {
  return (SKILL_TREE_EDGES[`${kind}-${index}`] ?? []).map(([k, i]) => ({ kind: k, index: i }));
}
export function skillTreePrereq(kind: SkillNodeKind, index: number):
  { kind: SkillNodeKind; index: number } | null {
  return skillTreePrereqs(kind, index)[0] ?? null;
}

// ---------- Lv.200 endgame (LEVEL_200_ENDGAME_SPEC_20261227) ----------
export type AffixId = 'ironhide'|'frenzy'|'vampiric'|'glacial'|'volatile'|'regen'|'summoner'|'warded';
export const AFFIX_ORDER: AffixId[] = ['ironhide','frenzy','vampiric','glacial','volatile','regen','summoner','warded'];
export interface AffixDef { id: AffixId; name: string; defMult?: number; dmgTakenMult?: number; dotExempt?: boolean;
  enrageAt?: { hpPct: number; atkMult: number; spdMult: number }; lifestealPct?: number;
  onHitGaugeDrain?: { pct: number; amount: number }; deathBlast?: { delayMs: number; pct: number };
  regenPerActPct?: number; summon?: { hpPct: number; atkPct: number; max: number; everyNth: number };
  wardAll?: { pct: number; everyNth: number }; }
export const AFFIXES: Record<AffixId, AffixDef> = {
  ironhide: { id:'ironhide', name:'강철피부', defMult:1.6, dmgTakenMult:0.8, dotExempt:true },
  frenzy: { id:'frenzy', name:'광분', enrageAt:{hpPct:0.35,atkMult:1.45,spdMult:1.25} },
  vampiric: { id:'vampiric', name:'흡혈', lifestealPct:0.30 },
  glacial: { id:'glacial', name:'빙결', onHitGaugeDrain:{pct:0.25,amount:20} },
  volatile: { id:'volatile', name:'폭발', deathBlast:{delayMs:1200,pct:0.18} },
  regen: { id:'regen', name:'재생', regenPerActPct:0.03 },
  summoner: { id:'summoner', name:'소환사', summon:{hpPct:0.25,atkPct:0.6,max:2,everyNth:3} },
  warded: { id:'warded', name:'수호', wardAll:{pct:0.12,everyNth:2} },
};
export function applyAffixes<T extends {def:number}>(def:T, ids:AffixId[]): T & {dmgTakenMult:number} {
  let d = def.def, mult = 1;
  for (const id of ids) { const a=AFFIXES[id]; if(a?.defMult) d=Math.round(d*a.defMult); if(a?.dmgTakenMult) mult*=a.dmgTakenMult; }
  return { ...def, def:d, dmgTakenMult:mult };
}
export function affixHooks(ids:AffixId[]): AffixDef[] { return ids.map(id=>AFFIXES[id]).filter(Boolean); }
export interface BossPhaseLike { atHpPct:number; name:string; shieldPct?:number; dmgTakenMult?:number; atkMult?:number; spdMult?:number; aoeBig?:boolean; summon?:{id:string;count:number}; enrage?:boolean; }
export function nextPhase(phases:BossPhaseLike[]|undefined, hpRatio:number, triggered:number): number {
  if (!phases?.length) return -1;
  for (let i=triggered+1;i<phases.length;i++) if (hpRatio < phases[i].atHpPct) return i;
  return -1;
}
export function dotTick(stacks:number, maxHp:number): number { return Math.round(Math.max(0,stacks)*0.025*maxHp); }
export function thornDamage(dealt:number, attackerMaxHp:number): number { return Math.min(Math.round(dealt*0.10), Math.round(attackerMaxHp*0.04)); }
export function infiniteContentLevel(floor:number): number { return Math.min(200, 45+Math.max(1,Math.floor(floor))); }
export function endlessAtkMult(floor:number): number { return 1+0.6*(endlessFloorMult(floor)-1); }
export function endlessMilestoneReward(floor:number): {gold:number;essence:number;gear:boolean} {
  const content=infiniteContentLevel(floor);
  return { gold: Math.round(40000*(1+content/20)), essence: Math.round(150*(1+content/20)), gear: floor%25===0 };
}
export function towerRecLevel(floor:number): number { return Math.round(80+(Math.max(1,Math.min(50,floor))-1)*120/49); }
// 7-day cumulative attendance. Uses the common KST 00:00 reset key
// (kstDateKey) shared with daily quests/bounty/challenge.
export interface AttendanceState { day: number; lastClaimDate: string; cycle: number; lastAutoOpenDate?: string; }
export interface AttendanceReward { gold: number; essence: number; consumableId?: string; consumableQty?: number; }
// Spec section 2 proposed values, kept as data so tuning touches only this table.
export const ATTENDANCE_REWARDS: AttendanceReward[] = [
  { gold: 500, essence: 20, consumableId: 'hpPotion', consumableQty: 3 },
  { gold: 800, essence: 30, consumableId: 'mpPotion', consumableQty: 3 },
  { gold: 1200, essence: 40 },
  { gold: 1500, essence: 50, consumableId: 'hpPotion', consumableQty: 5 },
  { gold: 2000, essence: 70, consumableId: 'mpPotion', consumableQty: 5 },
  { gold: 3000, essence: 90, consumableId: 'hpPotionL', consumableQty: 3 },
  { gold: 8000, essence: 250, consumableId: 'hpPotionL', consumableQty: 5 },
];
export function normalizeAttendance(raw: Partial<AttendanceState> | undefined | null): AttendanceState {
  const day = Number.isFinite(raw?.day) ? Math.min(7, Math.max(0, Math.floor(raw!.day!))) : 0;
  const cycle = Number.isFinite(raw?.cycle) ? Math.max(1, Math.floor(raw!.cycle!)) : 1;
  const lastClaimDate = typeof raw?.lastClaimDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastClaimDate) ? raw.lastClaimDate : '';
  const lastAutoOpenDate = typeof raw?.lastAutoOpenDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastAutoOpenDate) ? raw.lastAutoOpenDate : '';
  return lastAutoOpenDate ? { day, lastClaimDate, cycle, lastAutoOpenDate } : { day, lastClaimDate, cycle };
}
// Next claimable day (1..7) for display/claim, or 0 when already claimed in
// this KST day (or the clock moved backwards past the last claim).
export function attendanceNextDay(state: AttendanceState, todayKey: string): number {
  if (state.lastClaimDate && todayKey <= state.lastClaimDate) return 0;
  return state.day >= 7 ? 1 : state.day + 1;
}
export function claimAttendance(state: AttendanceState, todayKey: string):
  { state: AttendanceState; day: number; reward: AttendanceReward } | null {
  const day = attendanceNextDay(state, todayKey);
  if (!day) return null;
  const cycle = state.day >= 7 ? state.cycle + 1 : state.cycle;
  return { state: { day, lastClaimDate: todayKey, cycle, ...(state.lastAutoOpenDate ? { lastAutoOpenDate: state.lastAutoOpenDate } : {}) }, day, reward: ATTENDANCE_REWARDS[day-1] };
}
export function weekKeyKst(nowMs:number): string {
  // Monday 00:00 KST boundary: ISO week of the KST calendar date.
  const kst = new Date(nowMs + KST_OFFSET_MS);
  const d = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()));
  const day = (d.getUTCDay()+6)%7; d.setUTCDate(d.getUTCDate()-day+3);
  const first = new Date(Date.UTC(d.getUTCFullYear(),0,4));
  const fday=(first.getUTCDay()+6)%7; first.setUTCDate(first.getUTCDate()-fday+3);
  const week = 1+Math.round((d.getTime()-first.getTime())/(7*86400000));
  return `${d.getUTCFullYear()}-W${String(week).padStart(2,'0')}`;
}
function hashKey(s:string): number { let h=2166136261; for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);} return h>>>0; }
export function bountyTarget(kind:'daily'|'weekly', key:string, unlocked:string[], pool:Record<string,string[]>):
  {monsterId:string; affixes:AffixId[]} {
  const regions = unlocked.filter(r=>pool[r]?.length);
  const h = hashKey(kind+':'+key);
  const region = regions[h % Math.max(1,regions.length)] ?? 'meadow';
  const list = pool[region] ?? [];
  const monsterId = list[(h>>>8) % Math.max(1,list.length)] ?? 'slime';
  const a1=AFFIX_ORDER[(h>>>16)%8], a2=AFFIX_ORDER[((h>>>16)%8+3)%8];
  return { monsterId, affixes: kind==='weekly' ? [a1,a2] : [a1] };
}
export const ITEM_OPTION_RANGES: Record<string,[number,number]> = {
  atkPct:[1.5,4.0], hpPct:[2.0,5.0], defPct:[1.5,4.0], crit:[1.0,2.5], spd:[3,8], bossDmg:[3.0,6.0], pen:[2.0,5.0],
};
export function rollItemOptions(tier:number, rng:()=>number): Record<string,number> {
  if (tier < 1) return {};
  const keys=Object.keys(ITEM_OPTION_RANGES); const out:Record<string,number>={}; let budget=0;
  for (let n=0;n<2;n++) {
    const avail=keys.filter(k=>!(k in out)); const k=avail[Math.floor(rng()*avail.length)];
    const [lo,hi]=ITEM_OPTION_RANGES[k]; const floor = tier>=4 ? lo+(hi-lo)*0.7 : lo;
    let v=floor+rng()*(hi-floor); v=Math.round(v*10)/10;
    const cost=v/hi; if (budget+cost>1.6) v=Math.round(Math.max(lo,(1.6-budget)*hi)*10)/10;
    out[k]=v; budget+=v/hi;
  }
  return out;
}
export function refineCost(tier:number): {gold:number;essence:number} {
  const t=Math.max(4,Math.min(6,Math.floor(tier))); return { gold:500000*t, essence:200*t };
}
export function recommendedCpForRegion(recLv:number): number {
  const table:Record<number,number>={100:111000,120:149000,140:199000,160:263000,180:347000,200:457000};
  return table[recLv] ?? 0;
}
// Starlight awakening (SP sink): 5 nodes x5 ranks, ids awn_* in skillLevels.
export const AWAKEN_NODES = [
  { id:'awn_hp', name:'각성 생명', unlockLevel:100, maxRank:8, spPerRank:2, hpPct:0.02, atkPct:0, defPct:0, critAdd:0 },
  { id:'awn_atk', name:'각성 공격', unlockLevel:120, maxRank:8, spPerRank:2, hpPct:0, atkPct:0.015, defPct:0, critAdd:0 },
  { id:'awn_def', name:'각성 방어', unlockLevel:140, maxRank:8, spPerRank:2, hpPct:0, atkPct:0, defPct:0.02, critAdd:0 },
  { id:'awn_crit', name:'각성 치명', unlockLevel:160, maxRank:8, spPerRank:3, hpPct:0, atkPct:0, defPct:0, critAdd:0.01 },
  { id:'awn_reso', name:'초월 공명', unlockLevel:180, maxRank:8, spPerRank:4, hpPct:0.02, atkPct:0.02, defPct:0, critAdd:0 },
] as const;
export function awakenBonus(skillLevels:Record<string,number>): PassiveBonus {
  const out={...NO_PASSIVE};
  for (const n of AWAKEN_NODES){ const r=Math.min(n.maxRank,Math.max(0,skillLevels[n.id]??0));
    out.hpPct+=n.hpPct*r; out.atkPct+=n.atkPct*r; out.defPct+=n.defPct*r; out.critAdd+=n.critAdd*r; }
  return out;
}
export function awakenSpSpent(skillLevels:Record<string,number>): number {
  return AWAKEN_NODES.reduce((a,n)=>a+Math.min(n.maxRank,Math.max(0,skillLevels[n.id]??0))*n.spPerRank,0);
}
